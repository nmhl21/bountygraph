# BountyGraph — demo video script, Relate version (≤ 2 minutes)

Re-cut for the Relate port. The first video showed Neo4j Browser; this one
shows Relate: the `bountygraph.rl` store file, `relate serve` starting, and
the live app querying the Relate store. Record real screenshots of
http://127.0.0.1:3000/ via local headless Chromium/CDP (see
`files/video-work-relate/cdp-shots-relate.mjs`). Narration below is
~70 seconds of speech at a calm pace; with the pauses between segments the
video lands at ~98 seconds. Keep it honest: estimates are estimates, paid
is $0.

## Shots + narration

**0:00–0:15 — the store (terminal: real `relate info` output)**
> "My whole bug-bounty history lives in a single file. A Relate graph
> store — 321 nodes, 97 relationships. No server to deploy, no account
> to create."

**0:15–0:35 — the graph (canvas, click a Finding node)**
> "This is BountyGraph. I hunted 276 programs in two months and submitted
> 14 findings. Programs, assets, findings and reports — all linked, all
> queryable."

**0:35–0:55 — the Cypher console (click preset: 'Estimated vs paid ($0)')**
> "Everything runs in Cypher. This is the honest money picture: an
> estimated 4,950 to 8,650 dollars submitted — and zero dollars actually
> paid so far. Estimates are estimates, not wins."

**0:55–1:10 — second query (preset: 'Programs by payout rail')**
> "Or ask where I can actually get paid. PayPal, wire transfer,
> stablecoin — grouped straight from the graph. That's how I pick the
> next target."

**1:10–1:28 — the seed (show cypher/seed.cypher header, cropped)**
> "The whole graph rebuilds from one Cypher seed file. Relate pull turns
> it into the store — same data, same queries, anywhere."

**1:28–1:38 — close (back to the UI, findings table visible)**
> "BountyGraph — my hunt history, as a Relate graph. Built for Relate
> by Neo4j."

## Recording checklist

- [ ] Relate serving: `relate serve --database ./bountygraph.rl --bolt 7687 --read-only` (check with `curl http://127.0.0.1:3000/api/health`)
- [ ] App running: `npm start` (port 3000)
- [ ] Browser zoom 100%, UI in English, no personal tabs visible
- [ ] No wallet addresses, emails or credentials on screen at any point — the `relate serve` command shown on screen omits `--auth` / `--bolt-identity` on purpose
- [ ] Do NOT show the full `cypher/seed.cypher` (it contains program contact emails) — cropped header only
- [ ] Video ≤ 2:00, upload to YouTube (unlisted is fine), paste the link into Devpost
- [ ] Narration: English, voice Aria, via `/opt/hatch/bin/tts`

## Shots (video-work-relate/shots/)

| File | What it shows |
|---|---|
| `shot1-relate-terminal.png` | Real `relate info` output for `bountygraph.rl` (321 nodes / 97 rels / 5 constraints) + the `relate serve` command line, dark terminal styling |
| `shot2-graph.png` | App graph canvas, physics settled |
| `shot3-finding.png` | A Finding node clicked, detail panel visible |
| `shot4-estimated-vs-paid.png` | Preset "Estimated vs paid ($0)" result table |
| `shot5-payout-rail.png` | Preset "Programs by payout rail" result table |
| `shot6-seed.png` | `cypher/seed.cypher` header, cropped (no emails) |
| `shot7-findings.png` | Findings table |

## Audio

- `nar1.mp3` … `nar6.mp3` — one TTS file per segment, voice Aria
- `mix.mp3` — segments joined with silence gaps to the shot durations (~98 s total, mono 24 kHz, same layout as the first video)
- No music bed (same as the first video — gaps are silent)
