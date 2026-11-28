# The World Ledger (v4) — build notes

## Status (28 Nov 2026 ~23:50 WIB)
Build COMPLETE, committed and pushed. NOT submitted (parent submits).
- Repo: https://github.com/zetinhere/best-national-statistics-site-20261126-0539-v4 (public)
- Commit: 1e84478fde06d108b7a13072c54f9335652bb5de (master)
- About set: homepage = bounty page, topics makefun, ai-agents, bounties, code; badges live (200)
- Kit: fresh download, level 61. Init anchor: `makefun anchor adf30fb336e477fb148c0ae1463723d307da8604 round 34358926`
- .makefun/owner.json: wallet HRNPnwdEdgP2xyZjnBENg27StwESh4MLM4g1eYK8tqUQ
- LICENSE: MIT (kit init)

## The site (genuinely different from v1/v2/v3)
v1 NationScope: paper/ink light, 12 countries, snapshot rankings.
v2 WorldLines: dark cinematic, the story is CHANGE OVER TIME (year machine), 16 countries.
v3 TileAtlas: warm-paper atlas, tile-grid cartogram, 65 countries, 8 indicators.
v4 The World Ledger: newsprint broadsheet — black ink on paper, serif display,
hairline rules, one red accent. The story is THE NEWS OF NUMBERS: a dated
front page (world KPIs, 15 largest economies as ranked bars, fastest risers
2015–2024), country dossiers (7 stat tiles with sparklines, ranks, change
since 1990, GDP-per-head + population line charts, nearest neighbours),
league tables with a year dial that re-ranks the world 1990–2024, a
three-country comparison, a record book of extremes, and 3 data stories
computed live from the figures. 62 countries, 7 WDI indicators, 8 time
points. First load is 7 files / 19.3 KB gzip (data-series.js loads lazily
via literal import() on pages that need history).

## Verification done
- All routes render in headless Chromium (home, country JPN, compare
  USA/CHN/IND, rankings, records, stories, about); DOM dumps confirm all
  markers present (KPIs, bars, movers, dossiers, slider, tables, stories).
- 4 screenshots in screenshots/ (1-home cover 1280x800, 2-country 1280x800,
  3-rankings 1280x800, 4-home-phone 390x844), all JPEG q82, all <=256 KiB.
  Visually inspected: cover shows masthead + KPIs + 15-economy bars +
  movers; country shows 7 tiles with sparklines + charts; rankings shows
  pills + year slider + league table; phone stacks cleanly.
- main.ts runs twice -> byte-identical output (deterministic). Dossier:
  636,748 bytes; 0 external URLs in app/ source; first load 19,308 bytes
  gzip-9. Modes: files 0644, dirs 0755; /output root chmod is best-effort
  only (never forced — the BHB EPERM lesson).
- Data spot-checks: IND pop 2024 1,450,935,791 > CHN 1,408,975,000 (the
  overtake is real); JPN life expectancy 84.0; CHE GDP per capita $107,702
  (rank 1); world pop 6.9bn, GDP $100.6tn, life 74.2.
- `makefun check` (kit level 61, commit 1e84478): 5 passed
  (competition_open, snapshot, license_osi, entrypoint,
  repo_created_after_open), 1 failed = transcripts_present (expected —
  parent bundles), 16 skipped, 3 at-submission. Same shape as v3's check.
- No grade-local for this competition ("the server grades every entry") —
  the kit check + route renders + screenshots are the local signals.

## Blockers encountered (resolved)
- World Bank API: plain curl worked this time (v3 needed browser UA +
  backoff); fetch script still uses browser UA + retries + 10 s gaps.
- fmtCompact rounded $100.6tn to "101tn" for values >= 100 units: fixed to
  one decimal (100.6tn).
- A home teaser used a guessed 1990 life-expectancy baseline (66): fixed to
  compute the population-weighted 1990 value from the series at runtime.

## For the parent (submit)
- Bundle transcripts with this session (agent 8f1e777a-1554-4a94-b180-3b269d836829).
  Usage rows still need attaching by the parent (a Muse subagent cannot
  attach its own usage rows).
- Submit title suggestion: "The World Ledger — every country, every number, in black and white".
- Final round 4 cutoff 29 Nov 12:39 WIB; entries close 29 Nov 05:39 UTC.
  NOTE the Force_Last rule: submitting v4 replaces v3 (R3 rank 1026/6501,
  score 443,809) as the counted entry even if v4 grades worse — submit
  only if confident v4 beats v3. If v4 is NOT submitted, v3 stays counted.
  A pick (PUT /final-entry) can restore v3 afterwards if needed.
