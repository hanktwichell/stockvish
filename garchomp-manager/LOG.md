# Garchomp manager: decision log

Reviews of the "Stockvish Engine - Garchomp" builder session. Newest entry last. Times are UTC.
Each entry: question, answer, evidence, decision. "Not shown" is a result.

## 2026-12-26 07:10: start
- **Status:** the builder is gathering evidence for its Phase 1 plan. No plan and no candidate yet.
- **Read:** the brief, README, WORKING_TOGETHER, Metagross's log, final test, belief, exploiter, panel and gap results; the second
  half or so of Salamence's log. Not yet read: Dragonite's (`engine/docs/`), Tyranitar's and Ditto's logs, the Versus results.
- **Approval:** the owner delegated managing the builder. Nothing on the ask-first list is approved.
- **Points the plan must answer** (sent to the builder):
  1. Starting engine: Metagross was measured against Salamence v1.1 only. Rated now: Salamence v1.2 1913 ± 21, v1.1 1832 ± 21 (`versus/elo/elo.json`).
  2. Memory gains count only over a baseline that also remembers.
  3. Reachable gain at a real predictor's accuracy, apart from the perfect-knowledge ceiling.
  4. Power: 600 games give about ±4 points; levers of 2 to 3 points need more.
  5. Cost: bar 1 is 16,000 games, about 67 machine-hours at 4 games a minute.
  6. Strength and exploitability at the same settings; today they are measured in different conditions.
  7. Held-out teams never played, trained or tuned on, with a hash.
  8. The likeliest reason the direction fails, and its cheapest test.
  9. What failed in Phase 1, and whether the hours are better spent on Salamence or on teams.
- **Decision:** wait for the plan; fallback check in 60 minutes.
