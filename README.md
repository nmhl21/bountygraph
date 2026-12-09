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

- **Real Neo4j database** (Community 5.26) seeded from `cypher/seed.cypher` — 276 `Program`, 14 `Finding`, 16 `Asset`, 14 `Report`, 1 `Researcher` node.
- **Web UI** (`public/`): live graph visualisation (vis-network), a **read-only Cypher console** with preset showcase queries, findings table, searchable programs table, and a stats dashboard.
- **Read-only API**: the server rejects every write query (`CREATE`, `MERGE`, `DELETE`, `SET`, …), so the console is safe to demo.
- **Reproducible seed**: `scripts/generate-seed.py` rebuilds `cypher/seed.cypher` from `data/curated.json` + the hunter's `hunted-targets.md` slug list. Re-running the seed is idempotent (`MERGE … ON CREATE SET`).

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

### Option A — local Neo4j (no account needed)

```bash
# 1. Neo4j 5.x running locally (Community tarball or Docker)
#    docker compose up -d neo4j        # or: neo4j start
#    default bolt://127.0.0.1:7687, user neo4j / password bountygraph
#    (set the password first: neo4j-admin dbms set-initial-password bountygraph)

# 2. Install + seed + run
npm install
npm run seed        # loads cypher/seed.cypher via Bolt
npm start           # http://127.0.0.1:3000/
```

Low-memory note: the demo database runs fine with a 256 MB heap
(`server.memory.heap.max_size=256m`, pagecache 128 MB) — the whole graph is ~300 nodes.

### Option B — Neo4j Aura (free tier)

Point the app at your Aura instance instead:

```bash
NEO4J_URI=neo4j+s://<your-instance>.databases.neo4j.io \
NEO4J_USER=neo4j NEO4J_PASSWORD='<your-password>' \
npm run seed && npm start
```

Aura requires an account you create yourself on neo4j.com — the repo never creates accounts or credentials for you.

### Option C — Docker Compose (everything at once)

```bash
cp .env.example .env   # set NEO4J_PASSWORD
docker compose up --build
# app on http://localhost:3000, Neo4j Browser on http://localhost:7474
```

## API

| Endpoint | What it does |
|---|---|
| `GET /` | the UI |
| `GET /api/health` | Neo4j connectivity check |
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
├── server.js            # Node http server + read-only Cypher API (neo4j-driver)
├── public/              # UI: index.html, app.js, styles.css, vendor/vis-network
├── data/
│   ├── curated.json     # 52 curated programs, 14 findings, 16 assets (hand-checked)
│   └── hunted-slugs.txt # 224 bulk programs, generated from hunted-targets.md
├── cypher/
│   ├── seed.cypher      # canonical seed — paste into Neo4j Browser, or `npm run seed`
│   └── showcase.cypher  # 10 preset queries with comments
├── scripts/
│   ├── generate-seed.py # rebuilds seed.cypher from data/ + hunted-targets.md
│   └── seed.js          # loads seed.cypher into Neo4j over Bolt
├── docs/
│   ├── DEVPOST.md       # draft submission text
│   └── VIDEO-SCRIPT.md  # ≤2-minute demo video script
├── docker-compose.yml   # neo4j + app
└── Dockerfile
```

## Privacy

No wallet addresses, emails, API keys or credentials are stored in this repo. Finding notes are the hunter's own public bounty data; program notes quote only public program facts (reward tables, rails, submit routes).

## License

MIT — see `LICENSE`.
