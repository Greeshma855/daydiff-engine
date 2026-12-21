# DayDiff Rule Engine: Bolt Plan (AI-proposed, v1)

Language: JavaScript (Node 18+, no dependencies). Tests: `node --test`.

## Files
```
daydiff-engine/
  src/time.js        # clock-time helpers (midnight handling)
  src/evaluate.js    # per-goal evaluation for the 5 goal types
  src/suggest.js     # pick top leak + ONE suggestion
  src/engine.js      # public API: buildReport(goals, log, history)
  demo.js            # sample day -> prints report
  test/*.test.js     # unit tests
  package.json
```

## Data shapes
```js
// goal (rank 1 = most important)
{ id: "sleep", label: "Sleep by", type: "deadline", target: "00:00", rank: 1 }
{ id: "study", type: "duration", target: 120, rank: 2 }      // minutes, at least
{ id: "chat",  type: "limit",    target: 60,  rank: 3 }      // minutes, at most
{ id: "water", type: "quantity", target: 3, unit: "L", rank: 4 }
{ id: "meals", type: "yesno",    rank: 5 }

// log for one day (null = no log for the day = skipped)
{ date: "2026-12-20", values: { sleep: "03:00", study: 60, chat: 180, water: 1.5, meals: false } }
// a goal missing from values on a logged day = not done (0 / false / missed)
```

## Functions
1. `minutesLate(actual, target)` in time.js. It treats times up to 12h after the target as late (03:00 vs 00:00 = 180 late, not 21h early). Early or on time = 0.
2. `evaluateGoal(goal, value)` returns `{ id, status: "met"|"missed", gap, gapLabel }`.
   - duration/quantity: met if value >= target; gap = target - value
   - limit: met if value <= target; gap = value - target
   - deadline: met if minutesLate == 0; gap = minutesLate
   - yesno: met if value === true; gap = 1
3. `pickFix(evaluations, goals, history)`:
   - only missed goals; sort by rank ASC, then normalised gap DESC (gap / target), then consecutive missed days DESC (from history)
   - returns the first one, or null if all met
4. `suggestionFor(goal, evaluation)`. Template text per type:
   - value 0 / false: "Start small: try 15 min of yoga tomorrow."
   - partial: "Add 30 min more study tomorrow."
   - limit: "Cap chatting at 2h tomorrow (1h less)."
   - deadline: "Sleep 30 min earlier tonight (aim 02:30)."
   - never suggests lowering a target, and never targets a met goal
5. `topLeak(evaluations)`: the biggest time overrun among limit/duration/deadline goals (by minutes).
6. `buildReport(goals, log, history=[])` returns `{ date, skipped, results[], metCount, topLeak, suggestion }`.
   - log null/missing: `{ skipped: true, suggestion: null }`
   - all met: suggestion = "All goals met. Keep the same plan tomorrow."

## Test cases
1. duration met / missed, gap correct
2. limit over by 120 -> missed, gap 120
3. quantity 1.5 of 3 L -> missed
4. yes/no false and missing -> missed
5. deadline 03:00 vs 00:00 -> 180 min late (midnight case)
6. deadline 23:30 vs 00:00 -> met
7. goal missing on logged day -> counted as not done
8. no log -> skipped, no suggestion
9. all goals met -> maintenance message
10. ranking: rank-1 goal missed slightly beats rank-3 goal missed badly
11. tie on rank -> bigger normalised gap wins
12. tie on gap -> longer missed streak wins
13. never suggests reducing a met goal
14. zero-value goal -> "start small" wording
15. exactly one suggestion returned

## Out of scope for this bolt
UI, storage, accounts, sync, history persistence (history is passed in as an array).

## Changes after human review (Step 2) and validation (Step 4)
- Ranks are unique, so tie-breakers on gap and streak were removed.
- Normalised gap is internal only; wording is encouraging ("You're halfway there!").
- Deadline window changed: up to 6h before the target = on time, otherwise late (11:00 vs 22:30 = 12.5h late).
- Step sizes: the first version closed half the gap (suggested 2.5 L, 1h 30m earlier). Changed to small fixed steps: 30 min or 0.5 units, never more than the gap.
