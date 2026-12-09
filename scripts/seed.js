#!/usr/bin/env node
// Load cypher/seed.cypher into Neo4j via the Bolt driver.
// Env: NEO4J_URI (default bolt://127.0.0.1:7687),
//      NEO4J_USER (default neo4j), NEO4J_PASSWORD (default bountygraph)
const fs = require("fs");
const path = require("path");
const neo4j = require("neo4j-driver");

const URI = process.env.NEO4J_URI || "bolt://127.0.0.1:7687";
const USER = process.env.NEO4J_USER || "neo4j";
const PASSWORD = process.env.NEO4J_PASSWORD || "bountygraph";

function splitStatements(text) {
  // Split on top-level ';' — respects single-quoted strings and \' escapes.
  const out = [];
  let buf = "";
  let inStr = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      buf += ch;
      if (ch === "\\") {
        if (i + 1 < text.length) buf += text[++i];
      } else if (ch === "'") {
        inStr = false;
      }
      continue;
    }
    if (ch === "'") {
      inStr = true;
      buf += ch;
      continue;
    }
    if (ch === "/" && text[i + 1] === "/") {
      // line comment — skip to end of line
      while (i < text.length && text[i] !== "\n") i++;
      continue;
    }
    if (ch === ";") {
      const stmt = buf.trim();
      if (stmt) out.push(stmt);
      buf = "";
      continue;
    }
    buf += ch;
  }
  const tail = buf.trim();
  if (tail) out.push(tail);
  return out;
}

async function main() {
  const seedPath = path.join(__dirname, "..", "cypher", "seed.cypher");
  const text = fs.readFileSync(seedPath, "utf8");
  const stmts = splitStatements(text);
  console.log(`seed.cypher: ${stmts.length} statements`);

  const driver = neo4j.driver(URI, neo4j.auth.basic(USER, PASSWORD));
  const session = driver.session();
  let ok = 0;
  try {
    for (const stmt of stmts) {
      const res = await session.run(stmt);
      ok++;
      // print the trailing count queries
      if (/^MATCH \(p:Program\) RETURN count/.test(stmt) || /^MATCH \(f:Finding\) RETURN count/.test(stmt) || /^MATCH \(a:Asset\) RETURN count/.test(stmt) || /^MATCH \(r:Report\) RETURN count/.test(stmt)) {
        console.log(stmt, "=>", JSON.stringify(res.records.map((r) => r.toObject())));
      }
    }
    console.log(`OK: ${ok}/${stmts.length} statements executed`);
  } finally {
    await session.close();
    await driver.close();
  }
}

main().catch((e) => {
  console.error("SEED FAILED:", e.message);
  process.exit(1);
});
