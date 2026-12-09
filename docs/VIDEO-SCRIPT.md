# BountyGraph — demo video script (≤ 2 minutes)

Record a screen capture of http://127.0.0.1:3000/ with the Neo4j Browser
(http://127.0.0.1:7474) open in a second tab for one shot. Narration below is
~110 seconds at a calm pace. Keep it honest: estimates are estimates, paid is $0.

## Shots + narration

**0:00–0:15 — the problem (show the graph canvas)**
> "I hunted 276 bug-bounty programs in two months and submitted 14 findings.
> The data lived in scattered logs — so I put it in a graph."

**0:15–0:40 — the graph (zoom/pan the canvas, click a Finding node)**
> "BountyGraph is a real Neo4j database. Programs, assets, findings and
> reports — all linked. Click a finding and you see its severity, its
> estimate, and the honest downgrade risk."

**0:40–1:05 — the Cypher console (click preset: 'Estimated vs paid')**
> "Everything is queryable in Cypher. This one is the honest money picture:
> an estimated 4,950 to 8,650 dollars submitted — and zero dollars actually
> paid so far. Estimates are estimates, not wins."

**1:05–1:30 — second query (preset: 'Programs by payout rail')**
> "Or ask where I can actually get paid. PayPal, wire transfer, stablecoin —
> grouped straight from the graph. That's how I pick the next target."

**1:30–1:50 — the seed (show cypher/seed.cypher in the editor, then Neo4j Browser)**
> "The whole graph rebuilds from one Cypher seed file — paste it into Neo4j
> Browser and it's yours. Same data, same queries, anywhere."

**1:50–2:00 — close (back to the UI, findings table visible)**
> "BountyGraph — my hunt history, as a graph. Built for Relate by Neo4j."

## Recording checklist

- [ ] App running: `npm start` (port 3000), Neo4j running (port 7474)
- [ ] Browser zoom 100%, UI in English, no personal tabs visible
- [ ] No wallet addresses, emails or credentials on screen at any point
- [ ] Video ≤ 2:00, upload to YouTube (unlisted is fine), paste the link into Devpost
