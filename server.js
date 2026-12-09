#!/usr/bin/env node
// BountyGraph server — static UI + read-only Cypher API over a real Neo4j DB.
// Env: PORT (default 3000), NEO4J_URI (default bolt://127.0.0.1:7687),
//      NEO4J_USER (default neo4j), NEO4J_PASSWORD (default bountygraph)
const fs = require("fs");
const http = require("http");
const path = require("path");
const neo4j = require("neo4j-driver");

const PORT = Number(process.env.PORT || 3000);
const URI = process.env.NEO4J_URI || "bolt://127.0.0.1:7687";
const USER = process.env.NEO4J_USER || "neo4j";
const PASSWORD = process.env.NEO4J_PASSWORD || "bountygraph";

const driver = neo4j.driver(URI, neo4j.auth.basic(USER, PASSWORD));
const PUBLIC = path.join(__dirname, "public");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

// Read-only guard: the console may only run read queries.
const WRITE_RE = /\b(CREATE|MERGE|DELETE|DETACH|SET|REMOVE|DROP|LOAD\s+CSV|FOREACH|CALL\s+apoc|CALL\s+db\.create|CALL\s+db\.drop)\b/i;
function isReadOnly(q) {
  const t = q.trim();
  if (!t || WRITE_RE.test(t)) return false;
  return /^(MATCH|WITH|RETURN|CALL|UNWIND|SHOW|EXPLAIN|PROFILE)\b/i.test(t);
}

function toPlain(v) {
  if (v === null || v === undefined) return null;
  if (neo4j.isInt(v)) return v.toNumber();
  if (Array.isArray(v)) return v.map(toPlain);
  if (typeof v === "object") {
    if (v.constructor && v.constructor.name === "Node") {
      return {
        id: v.identity.toNumber(),
        labels: v.labels,
        properties: toPlain(v.properties),
      };
    }
    if (v.constructor && v.constructor.name === "Relationship") {
      return {
        id: v.identity.toNumber(),
        type: v.type,
        start: v.start.toNumber(),
        end: v.end.toNumber(),
        properties: toPlain(v.properties),
      };
    }
    if (v.constructor && v.constructor.name === "Path") {
      return { segments: v.segments.map((s) => ({ start: toPlain(s.start), relationship: toPlain(s.relationship), end: toPlain(s.end) })) };
    }
    const o = {};
    for (const [k, val] of Object.entries(v)) o[k] = toPlain(val);
    return o;
  }
  return v;
}

async function runQuery(query, params = {}) {
  const session = driver.session({ defaultAccessMode: neo4j.session.READ });
  try {
    const res = await session.run(query, params);
    const columns = res.records.length ? res.records[0].keys : [];
    const rows = res.records.map((rec) =>
      rec.keys.map((k) => toPlain(rec.get(k)))
    );
    // collect graph elements for the visualiser
    const nodes = new Map();
    const rels = new Map();
    for (const rec of res.records) {
      for (const k of rec.keys) {
        const v = rec.get(k);
        const walk = (x) => {
          if (!x || typeof x !== "object") return;
          if (x.constructor && x.constructor.name === "Node") {
            const p = toPlain(x);
            if (!nodes.has(p.id)) nodes.set(p.id, p);
          } else if (x.constructor && x.constructor.name === "Relationship") {
            const p = toPlain(x);
            if (!rels.has(p.id)) rels.set(p.id, p);
          } else if (x.constructor && x.constructor.name === "Path") {
            for (const s of x.segments) { walk(s.start); walk(s.relationship); walk(s.end); }
          } else if (Array.isArray(x)) x.forEach(walk);
        };
        walk(v);
      }
    }
    return {
      columns,
      rows,
      graph: { nodes: [...nodes.values()], relationships: [...rels.values()] },
    };
  } finally {
    await session.close();
  }
}

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
  res.end(body);
}

function sendFile(res, file) {
  const ext = path.extname(file).toLowerCase();
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end("not found"); return; }
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(data);
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (c) => { body += c; if (body.length > 200000) req.destroy(); });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const p = url.pathname;

    if (p === "/" || p === "/index.html") return sendFile(res, path.join(PUBLIC, "index.html"));
    if (p.startsWith("/vendor/") || p === "/app.js" || p === "/styles.css") {
      const file = path.join(PUBLIC, decodeURIComponent(p));
      if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end("forbidden"); }
      return sendFile(res, file);
    }

    if (p === "/api/health") {
      const s = driver.session();
      try { await s.run("RETURN 1 AS ok"); return sendJson(res, 200, { ok: true }); }
      finally { await s.close(); }
    }

    if (p === "/api/stats" && req.method === "GET") {
      const out = await runQuery(
        `MATCH (p:Program) WITH count(p) AS programs
         MATCH (f:Finding) WITH programs, count(f) AS findings
         MATCH (a:Asset) WITH programs, findings, count(a) AS assets
         MATCH (rep:Report) WITH programs, findings, assets, count(rep) AS reports
         MATCH (f2:Finding) WHERE f2.currency = 'USD' AND f2.estimateLow IS NOT NULL
         WITH programs, findings, assets, reports,
              sum(f2.estimateLow) AS estLowUsd, sum(f2.estimateHigh) AS estHighUsd
         MATCH (r:Researcher) RETURN programs, findings, assets, reports,
              estLowUsd, estHighUsd, r.totalPaidUsd AS paidUsd, r.handle AS handle`
      );
      return sendJson(res, 200, out.rows[0] ? {
        programs: out.rows[0][0], findings: out.rows[0][1], assets: out.rows[0][2],
        reports: out.rows[0][3], estLowUsd: out.rows[0][4], estHighUsd: out.rows[0][5],
        paidUsd: out.rows[0][6], handle: out.rows[0][7],
      } : {});
    }

    if (p === "/api/findings" && req.method === "GET") {
      const out = await runQuery(
        `MATCH (f:Finding)-[:REPORTED_TO]->(p:Program)
         RETURN f.id AS id, f.title AS title, f.severity AS severity, f.cvss AS cvss,
                f.estimateLow AS estLow, f.estimateHigh AS estHigh, f.currency AS currency,
                f.status AS status, f.sentDate AS sent, f.reference AS reference,
                p.name AS program
         ORDER BY f.estimateHigh DESC, f.sentDate DESC`
      );
      return sendJson(res, 200, { columns: out.columns, rows: out.rows });
    }

    if (p === "/api/programs" && req.method === "GET") {
      const status = url.searchParams.get("status") || "";
      const q = status
        ? `MATCH (p:Program) WHERE p.status = $status RETURN p.name AS name, p.platform AS platform, p.maxReward AS maxReward, p.currency AS currency, p.rail AS rail, p.status AS status, p.huntedDate AS hunted, p.note AS note ORDER BY p.name`
        : `MATCH (p:Program) RETURN p.name AS name, p.platform AS platform, p.maxReward AS maxReward, p.currency AS currency, p.rail AS rail, p.status AS status, p.huntedDate AS hunted, p.note AS note ORDER BY p.name`;
      const out = await runQuery(q, status ? { status } : {});
      return sendJson(res, 200, { columns: out.columns, rows: out.rows });
    }

    if (p === "/api/graph" && req.method === "GET") {
      // Curated layer only (bulk slug programs excluded — they have platform 'unknown').
      const out = await runQuery(
        `MATCH (n) WHERE NOT (n:Program AND n.platform = 'unknown')
         OPTIONAL MATCH (n)-[rel]-(m) WHERE NOT (m:Program AND m.platform = 'unknown')
         RETURN n, rel, m`
      );
      return sendJson(res, 200, out.graph);
    }

    if (p === "/api/query" && req.method === "POST") {
      const body = JSON.parse((await readBody(req)) || "{}");
      const query = String(body.query || "");
      if (!isReadOnly(query)) {
        return sendJson(res, 400, { error: "Only read queries are allowed (MATCH / RETURN / WITH). No writes." });
      }
      try {
        const out = await runQuery(query);
        return sendJson(res, 200, { ...out, truncated: out.rows.length >= 200 });
      } catch (e) {
        return sendJson(res, 400, { error: e.message });
      }
    }

    res.writeHead(404);
    res.end("not found");
  } catch (e) {
    console.error(e);
    sendJson(res, 500, { error: String(e.message || e) });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`BountyGraph running at http://127.0.0.1:${PORT}/ (Neo4j ${URI})`);
});
