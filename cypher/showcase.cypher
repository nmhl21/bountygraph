// BountyGraph — showcase Cypher queries (also the presets in the web UI).
// Paste any of these into Neo4j Browser or the BountyGraph query console.
// Honest framing: estimates are estimates, not wins. Total paid so far: $0.

// 1. All submitted findings, worst first
MATCH (f:Finding)-[:REPORTED_TO]->(p:Program)
RETURN f.id AS id, f.title AS finding, f.severity AS severity,
       f.estimateLow AS estLow, f.estimateHigh AS estHigh, f.status AS status,
       p.name AS program
ORDER BY f.estimateHigh DESC;

// 2. Estimated (unpaid) value vs actually paid — the honest money picture
MATCH (f:Finding)
WHERE f.estimateLow IS NOT NULL
RETURN sum(f.estimateLow) AS estLowTotalUsd, sum(f.estimateHigh) AS estHighTotalUsd,
       0 AS paidUsd;

// 3. Programs by payout rail — where can the hunter actually get paid?
MATCH (p:Program)
RETURN p.rail AS rail, count(p) AS programs
ORDER BY programs DESC;

// 4. Programs hunted to zero findings (the grind, 9–10 Dec 2026)
MATCH (r:Researcher)-[:HUNTED]->(p:Program)
WHERE p.status = 'hunted-0'
RETURN p.name AS program, p.platform AS platform, p.maxReward AS maxReward,
       p.rail AS rail, p.huntedDate AS hunted
ORDER BY p.huntedDate DESC, p.name;

// 5. Everything submitted to one program (Bullpen: A-3 + O-1)
MATCH (f:Finding)-[:REPORTED_TO]->(p:Program {name: 'Bullpen'})
RETURN f.id AS id, f.severity AS severity, f.title AS title, f.status AS status;

// 6. Full neighbourhood of one finding: finding -> program -> assets + report
MATCH (f:Finding {id: 'COMPENDIA-F1'})-[:REPORTED_TO]->(p:Program)
OPTIONAL MATCH (p)-[:HAS_ASSET]->(a:Asset)
OPTIONAL MATCH (f)-[:EVIDENCED_BY]->(rep:Report)
RETURN f, p, a, rep;

// 7. Findings by severity
MATCH (f:Finding)
RETURN f.severity AS severity, count(f) AS findings
ORDER BY findings DESC;

// 8. Programs by status (submitted / hunted-0 / parked / triaged-no-go / closed-0)
MATCH (p:Program)
RETURN p.status AS status, count(p) AS programs
ORDER BY programs DESC;

// 9. The whole graph, small enough to draw (curated layer only)
MATCH (r:Researcher)-[rel]-(n)
WHERE NOT n:Program OR n.status <> 'hunted-0'
RETURN r, rel, n;

// 10. Which programs still pay via PayPal? (the rail the hunter actually has)
MATCH (p:Program)
WHERE p.rail CONTAINS 'PayPal'
RETURN p.name AS program, p.maxReward AS maxReward, p.currency AS currency,
       p.status AS status
ORDER BY p.maxReward DESC;
