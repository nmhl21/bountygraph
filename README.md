# BountyGraph 🕸️

**A graph database of one bug-bounty hunter's real data — programs, assets, findings — queryable in Cypher.**

Built for [Relate by Neo4j](https://devpost.com) (Devpost). The hunter is **nmhl21**; the data is his real hunt history from Nov–Dec 2026: 276 programs, 14 submitted findings, 16 in-scope assets, 14 reports.

## Honest numbers (read this first)

| | |
|---|---|
| Findings submitted | 14 |
| Estimated value (USD) | **$4,950 – $8,650** |
| Actually paid | **$0** |

Estimates are estimates, not wins. Most findings are still awaiting triage, and several carry honest downgrade risks (testnet-only targets, $0 funds at risk, duplicate/closed reports). This app shows the grind as it is — including 39 programs hunted to zero findings in two days.

## What it does

- **Real Relate store** (`bountygraph.rl`, single file) — 276 `Program`, 14 `Finding`, 16 `Asset`, 14 `Report`, 1 `Researcher` node. The store was pulled from the local Neo4j seed with `relate pull` (data + 5 uniqueness constraints); the human-readable seed is `cypher/seed.cypher`.
- **Web UI** (`public/`): live graph visualisation (vis-network), a **read-only Cypher console** with preset showcase queries, findings table, searchable programs table, and a stats dashboard.
- **Read-only API**: the server rejects every write query (`CREATE`, `MERGE`, `DELETE`, `SET`, …), so the console is safe to demo.
- **Reproducible seed**: `scripts/generate-seed.py` rebuilds `cypher/seed.cypher` from `data/curated.json` + the hunter's `hunted-targets.md` slug list. Re-running the seed is idempotent (`MERGE … ON CREATE SET`).

## How it uses Relate

- **Mode: single file** — the whole graph lives in one file, `bountygraph.rl` (299 KB), committed to this repo.
- **Why this mode:** one inspectable file judges can open with the Relate CLI (`relate --database ./bountygraph.rl --read-only "MATCH (n) RETURN count(n) AS n"`), no server to deploy, no account to create, and the graph ships in the repo.
- **What the graph models:** a hunter's real programs (with platform, max reward, payout rail, fee, status), their in-scope assets, submitted findings (severity, CVSS, estimated value, downgrade risk), and the reports that carried them — all linked researcher → programs → assets, findings → programs → reports.
- **How the app talks to it:** the Node app is unchanged — it still speaks Bolt via `neo4j-driver` to `relate serve --bolt 7687`. Relate 1.6.0 speaks Bolt 4.4/5.4, so **no code changes were needed** to swap the database. The store is served read-only (`--read-only`), and the API rejects every write query anyway.
- **Seed provenance:** the store was built with `relate pull` from the local Neo4j 5.26 that originally held the seed (data + 5 uniqueness constraints copied over). The canonical human-readable seed remains `cypher/seed.cypher`.

## Data model

```
(Researcher {handle: 'nmhl21'})
  -[:HUNTED {outcome: '0 findings', date}]-> (Program)
  -[:SUBMITTED]-> (Finding)

(Program {name, platform, maxReward, currency, rail, fee, status, submitRoute, note})
  -[:HAS_ASSET]-> (Asset {name, kind, url})

(Finding {id, title, severity, cvss, estimateLow, estimateHigh, currency, status, sentDate, route, reference, downgradeRisk, note})
  -[:REPORTED_TO]-> (Program)
  -[:EVIDENCED_BY]-> (Report {id, reference, route, sentDate})
```

Program statuses: `submitted`, `hunted-0`, `parked`, `triaged-no-go`, `triaged-unverified`, `closed-0`.

## Quickstart

### Prerequisites

- Node.js 18+
- Relate CLI v1.6.0 — install with the signature-checked installer:
  `curl -sSfL https://relatedb.ai/install.sh | bash`, then `relate --version`.

### Run with Relate (recommended)

```bash
# 1. Serve the Relate store over Bolt (read-only)
relate serve --database ./bountygraph.rl --bolt 7687 --read-only \
  --auth neo4j:bountygraph --bolt-identity Neo4j/5.26.0

# 2. Install + run the app (new terminal)
npm install
npm start           # http://127.0.0.1:3000/
```

The app connects to `bolt://127.0.0.1:7687` with user `neo4j` /
password `bountygraph` (same defaults as before — set them with
`NEO4J_URI` / `NEO4J_USER` / `NEO4J_PASSWORD` if you change them).

### Inspect the store directly

```bash
relate --database ./bountygraph.rl --read-only --mode envelope \
  "MATCH (n) RETURN labels(n) AS labels, count(*) AS nodes ORDER BY nodes DESC"
relate info --database ./bountygraph.rl   # constraints + index catalog
```

### Rebuilding the store (optional)

The shipped `bountygraph.rl` was built with `relate pull` from the local
Neo4j 5.26 that originally held the seed. To rebuild from the canonical
seed instead: load `cypher/seed.cypher` into a local Neo4j
(`npm run seed`), then `relate pull --from neo4j.env --database
./bountygraph.rl`, where `neo4j.env` holds `NEO4J_URI` / `NEO4J_USERNAME` /
`NEO4J_PASSWORD` / `NEO4J_DATABASE` and is never committed.

### Legacy: local Neo4j / Aura

The app is Bolt-agnostic, so it also runs against a local Neo4j 5.26
(`npm run seed && npm start`) or an Aura free-tier instance
(`NEO4J_URI=neo4j+s://<your-instance>.databases.neo4j.io ...`). Those
paths predate the Relate port; the submission runs on Relate.

### Docker Compose (legacy, untested)

`docker-compose.yml` still starts a Neo4j service (the pre-port setup)
and is untested on this VM (`docker run` is broken here). Use the Relate
quickstart above instead.

## API

| Endpoint | What it does |
|---|---|
| `GET /` | the UI |
| `GET /api/health` | Relate connectivity check (Bolt) |
| `GET /api/stats` | counts + estimated-vs-paid totals |
| `GET /api/findings` | submitted findings, worst first |
| `GET /api/programs[?status=…]` | all programs (filter by status) |
| `GET /api/graph` | curated layer as nodes + relationships (for the visualiser) |
| `POST /api/query` | `{query}` — read-only Cypher; returns columns, rows, and graph elements |

## Showcase queries

See `cypher/showcase.cypher` (also the preset buttons in the UI):

1. All submitted findings, worst first
2. Estimated (unpaid) value vs actually paid — the honest money picture
3. Programs by payout rail
4. Programs hunted to zero findings
5. Findings by severity
6. PayPal programs (the rail the hunter actually has)

## Project structure

```
bountygraph/
├── bountygraph.rl       # the Relate store (single file, 321 nodes / 97 rels, 5 constraints)
├── server.js            # Node http server + read-only Cypher API (neo4j-driver, Bolt)
├── public/              # UI: index.html, app.js, styles.css, vendor/vis-network
├── data/
│   ├── curated.json     # 52 curated programs, 14 findings, 16 assets (hand-checked)
│   └── hunted-slugs.txt # 224 bulk programs, generated from hunted-targets.md
├── cypher/
│   ├── seed.cypher      # canonical seed — the source `relate pull` built the store from
│   └── showcase.cypher  # 10 preset queries with comments
├── scripts/
│   ├── generate-seed.py # rebuilds seed.cypher from data/ + hunted-targets.md
│   └── seed.js          # loads seed.cypher into Neo4j over Bolt (seed source only)
├── docs/
│   ├── DEVPOST.md       # draft submission text
│   └── VIDEO-SCRIPT.md  # ≤2-minute demo video script
├── docker-compose.yml   # legacy Neo4j setup (pre-port; untested)
└── Dockerfile
```

## Privacy

No wallet addresses, emails, API keys or credentials are stored in this repo. Finding notes are the hunter's own public bounty data; program notes quote only public program facts (reward tables, rails, submit routes).

## License

MIT — see `LICENSE`.
