/* BountyGraph UI — talks to the read-only Cypher API of server.js */
const $ = (s) => document.querySelector(s);

const PRESETS = [
  ["All submitted findings", `MATCH (f:Finding)-[:REPORTED_TO]->(p:Program)
RETURN f.id AS id, f.title AS finding, f.severity AS severity, f.estimateLow AS estLow, f.estimateHigh AS estHigh, f.status AS status, p.name AS program
ORDER BY f.estimateHigh DESC`],
  ["Estimated vs paid ($0)", `MATCH (f:Finding)
WHERE f.estimateLow IS NOT NULL
RETURN sum(f.estimateLow) AS estLowTotalUsd, sum(f.estimateHigh) AS estHighTotalUsd, 0 AS paidUsd`],
  ["Programs by payout rail", `MATCH (p:Program)
RETURN p.rail AS rail, count(p) AS programs ORDER BY programs DESC`],
  ["Hunted to 0 findings", `MATCH (r:Researcher)-[:HUNTED]->(p:Program)
WHERE p.status = 'hunted-0'
RETURN p.name AS program, p.platform AS platform, p.maxReward AS maxReward, p.rail AS rail, p.huntedDate AS hunted
ORDER BY p.huntedDate DESC, p.name`],
  ["Findings by severity", `MATCH (f:Finding)
RETURN f.severity AS severity, count(f) AS findings ORDER BY findings DESC`],
  ["PayPal programs", `MATCH (p:Program)
WHERE p.rail CONTAINS 'PayPal'
RETURN p.name AS program, p.maxReward AS maxReward, p.currency AS currency, p.status AS status
ORDER BY p.maxReward DESC`],
];

let network = null;
let allPrograms = [];

const SEV_COLOR = { Severe: "#f87171", High: "#f87171", Medium: "#fbbf24", Low: "#34d399", Info: "#34d399" };
function nodeColor(n) {
  const l = n.labels[0];
  if (l === "Researcher") return "#a78bfa";
  if (l === "Program") return "#60a5fa";
  if (l === "Asset") return "#4ade80";
  if (l === "Report") return "#9ca3af";
  if (l === "Finding") return SEV_COLOR[n.properties.severity] || "#fbbf24";
  return "#888";
}
function nodeLabel(n) {
  const p = n.properties;
  return p.name || p.title || p.id || p.handle || n.labels[0];
}

function drawGraph(graph) {
  const nodes = new vis.DataSet(graph.nodes.map((n) => ({
    id: n.id, label: nodeLabel(n),
    title: Object.entries(n.properties).map(([k, v]) => `${k}: ${v}`).join("\n"),
    color: { background: nodeColor(n), border: nodeColor(n) },
    font: { color: "#e6e9ef", size: 12 },
    shape: n.labels[0] === "Finding" ? "diamond" : n.labels[0] === "Researcher" ? "star" : "dot",
    size: n.labels[0] === "Researcher" ? 26 : 16,
    _raw: n,
  })));
  const edges = new vis.DataSet(graph.relationships.map((r) => ({
    id: r.id, from: r.start, to: r.end, label: r.type,
    font: { color: "#9aa3b2", size: 10 }, color: { color: "#4b5563" },
    arrows: "to",
  })));
  const data = { nodes, edges };
  const options = {
    physics: { stabilization: { iterations: 200 }, barnesHut: { gravitationalConstant: -8000, springLength: 140 } },
    interaction: { hover: true, tooltipDelay: 100 },
  };
  if (!network) {
    network = new vis.Network($("#network"), data, options);
    network.on("click", (ev) => {
      if (!ev.nodes.length) return;
      const n = nodes.get(ev.nodes[0]);
      $("#nodeDetail").textContent =
        `${n._raw.labels.join(" : ")} — ${nodeLabel(n._raw)}\n` +
        Object.entries(n._raw.properties).map(([k, v]) => `  ${k}: ${v}`).join("\n");
    });
  } else {
    network.setData(data);
  }
}

async function loadStats() {
  const r = await fetch("/api/stats");
  const s = await r.json();
  const fmt = (n) => n == null ? "—" : "$" + Number(n).toLocaleString("en-US");
  $("#estRange").textContent = `${fmt(s.estLowUsd)}–${fmt(s.estHighUsd)} USD estimated`;
  $("#stats").innerHTML = [
    [s.programs, "programs in the graph"],
    [s.findings, "findings submitted"],
    [`${fmt(s.estLowUsd)}–${fmt(s.estHighUsd)}`, "estimated value (USD, unpaid)"],
    [`$${Number(s.paidUsd || 0).toLocaleString("en-US")}`, "actually paid — honest $0"],
    [s.assets, "in-scope assets"],
    [s.reports, "reports filed"],
  ].map(([v, l]) => `<div class="card"><b>${v}</b><span>${l}</span></div>`).join("");
}

async function loadGraph() {
  const r = await fetch("/api/graph");
  drawGraph(await r.json());
}

async function loadFindings() {
  const r = await fetch("/api/findings");
  const { rows } = await r.json();
  const fmtEst = (lo, hi, cur) =>
    lo == null ? "—" : lo === hi ? `${cur} ${lo}` : `${cur} ${lo}–${hi}`;
  $("#findingsTable tbody").innerHTML = rows.map(([id, title, sev, cvss, lo, hi, cur, status, sent, ref, prog]) =>
    `<tr><td>${id}</td><td>${title}</td><td>${prog}</td>
     <td class="sev-${sev}">${sev}${cvss ? ` (${cvss})` : ""}</td>
     <td>${fmtEst(lo, hi, cur)}</td><td>${status}</td><td>${sent}</td></tr>`).join("");
}

function renderPrograms() {
  const f = $("#statusFilter").value;
  const q = $("#programSearch").value.trim().toLowerCase();
  const rows = allPrograms.filter((r) => {
    if (f && r[5] !== f) return false;
    if (q && !r.join(" ").toLowerCase().includes(q)) return false;
    return true;
  });
  $("#programCount").textContent = `(${rows.length} of ${allPrograms.length} shown)`;
  const fmtMax = (v, cur) => v == null ? "—" : `${cur} ${Number(v).toLocaleString("en-US")}`;
  $("#programsTable tbody").innerHTML = rows.map(([name, platform, max, cur, rail, status, hunted, note]) =>
    `<tr><td><strong>${name}</strong></td><td>${platform}</td><td>${fmtMax(max, cur)}</td>
     <td>${rail}</td><td>${status}</td><td>${note || ""}</td></tr>`).join("");
}

async function loadPrograms() {
  const r = await fetch("/api/programs");
  const { rows } = await r.json();
  allPrograms = rows;
  renderPrograms();
}

function renderTable(columns, rows) {
  if (!rows.length) return "<p class='muted'>No rows returned.</p>";
  return `<div class="tablewrap"><table><thead><tr>${columns.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${
    rows.map((row) => `<tr>${row.map((c) => `<td>${c == null ? "" : String(c).replace(/</g, "&lt;")}</td>`).join("")}</tr>`).join("")
  }</tbody></table></div>`;
}

async function runQuery() {
  const q = $("#cypher").value;
  $("#queryError").hidden = true;
  $("#queryStatus").textContent = "Running…";
  try {
    const r = await fetch("/api/query", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: q }),
    });
    const out = await r.json();
    if (!r.ok) throw new Error(out.error || `HTTP ${r.status}`);
    $("#queryStatus").textContent = `${out.rows.length} row(s)${out.truncated ? " (truncated at 200)" : ""} · ${out.graph.nodes.length} node(s), ${out.graph.relationships.length} relationship(s) in result`;
    $("#queryResult").innerHTML = renderTable(out.columns, out.rows);
    if (out.graph.nodes.length) drawGraph(out.graph);
  } catch (e) {
    $("#queryStatus").textContent = "";
    $("#queryError").hidden = false;
    $("#queryError").textContent = e.message;
  }
}

function initPresets() {
  $("#presets").innerHTML = PRESETS.map(([label], i) =>
    `<button class="btn" data-i="${i}">${label}</button>`).join("");
  $("#presets").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-i]");
    if (!b) return;
    $("#cypher").value = PRESETS[Number(b.dataset.i)][1];
  });
  $("#cypher").value = PRESETS[0][1];
}

document.addEventListener("DOMContentLoaded", () => {
  initPresets();
  $("#runQuery").addEventListener("click", runQuery);
  $("#resetGraph").addEventListener("click", loadGraph);
  $("#statusFilter").addEventListener("change", renderPrograms);
  $("#programSearch").addEventListener("input", renderPrograms);
  loadStats().catch((e) => console.error(e));
  loadGraph().catch((e) => console.error(e));
  loadFindings().catch((e) => console.error(e));
  loadPrograms().catch((e) => console.error(e));
});
