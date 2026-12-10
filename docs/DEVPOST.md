# BountyGraph — Devpost submission draft (Relate by Neo4j)

> TODO for the user (Nur): fill in the video URL after recording, then paste
> these fields into Devpost and tap submit before **12 Dec 2026 10:00 WITA**.
> Do NOT invent a video URL or a live demo URL — leave them blank until real.

## Project name

**BountyGraph**

## Tagline

One bug-bounty hunter's real programs, assets and findings — as a Relate graph you can query in Cypher.

## Description (Devpost "About" / inspiration)

Every bug-bounty hunter keeps the same mess in their head: which programs did I
already hunt? What did I submit, where, for how much — and what actually paid?
I hunted 276 programs in two months and submitted 14 findings. The data lived
in scattered hunt logs and spreadsheets, and the same question kept coming back:
"did I already check this one?"

BountyGraph turns that history into a real Relate graph: `Program` nodes with
platform, max reward, payout rail and fee; `Asset` nodes for what's actually
in scope; `Finding` nodes with severity, CVSS, estimate and an honest downgrade
risk; `Report` nodes with the submit route and date. Everything is linked —
researcher → programs → assets, findings → programs → reports — and queryable
with plain Cypher. The graph lives in a single Relate store file
(`bountygraph.rl`) that ships in the repo — no server to deploy, no account.

## What it does

- Ships a real Relate 1.6.0 store (`bountygraph.rl`, single file: 321 nodes,
  97 relationships, 5 uniqueness constraints), served read-only over Bolt —
  the same Node app, zero code changes, because Relate speaks Bolt.
- Web UI: live graph visualisation, a **read-only Cypher console** with 6
  preset showcase queries, a findings table, and a searchable programs table.
- Dashboard with honest numbers: estimated $4,950–$8,650 vs **$0 actually paid**.
- The seed is reproducible: `scripts/generate-seed.py` rebuilds it from
  `data/curated.json` plus the hunter's 275-entry hunted-targets list, and
  `relate pull` turns the seed into the shipped store.

## How it was built

- **Relate 1.6.0** — single-file store (`bountygraph.rl`), served read-only
  over Bolt with `relate serve`; seeded by `relate pull` from the local
  Neo4j 5.26 that originally held the seed
- **Node.js** + `neo4j-driver` (Bolt) — plain `node:http`, no framework;
  unchanged by the port, because Relate speaks Bolt
- **vis-network** for the graph canvas (vendored, works offline)
- **Cypher** for the seed and all showcase queries
- Data: the hunter's own hunt logs (Nov–Dec 2026), hand-curated into
  `data/curated.json`

## Honest framing (do not edit this out)

- Total paid bounty so far: **$0**. The $4,950–$8,650 is an *estimate* of
  submitted findings, not winnings — several are still in triage, and the
  app records each finding's downgrade risk in plain text.
- 39 programs were hunted to zero findings in two days. The graph shows the
  grind, not just the wins.
- Prizes are hardware (Mac Studio / Mac mini), 3 winners of 927.

## Built with

Relate, Cypher, Node.js, JavaScript, vis-network, Neo4j (seed source only)

## Links (fill in before submitting)

- GitHub repo: https://github.com/nmhl21/bountygraph (public, tagged `relate`)
- Demo video (≤2 min): _(paste YouTube link after the re-cut — the first
  upload shows Neo4j Browser and must be replaced by a video showing the
  Relate store running)_
- Live demo: _(optional — the app runs locally; see README. Leave blank if not hosted.)_

## Submission checklist

- [x] GitHub repo public, tagged `relate` + `relate-neo4j-hackathon`
- [x] Relate store committed (`bountygraph.rl`) + README "How it uses Relate" section
- [ ] Devpost account + project created (user)
- [ ] Demo video re-cut showing Relate, ≤2 minutes, uploaded to YouTube (user — see `docs/VIDEO-SCRIPT.md`, update narration to "Relate graph")
- [ ] Video URL pasted into Devpost (user)
- [ ] Submit tapped before 12 Dec 2026 10:00 WITA (user)
