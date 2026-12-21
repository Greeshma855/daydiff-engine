import { toMinutes, formatClock } from "./time.js";

// Fixed small steps (user decision after seeing the first results):
// 30 min for time goals, 0.5 units for quantities, never more than the gap.
const TIME_STEP = 30;
const QTY_STEP = 0.5;
const step = (gap, size) => Math.min(gap, size);
const fmtMins = (m) => (m >= 60 && m % 60 === 0 ? `${m / 60}h` : m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`);

// One fix: the highest-ranked (rank 1 = most important) missed goal.
// Ranks are unique, so no tie-breaking is needed.
export function pickFix(goals, evaluations) {
  const missed = goals
    .filter((g) => evaluations[g.id].status === "missed")
    .sort((a, b) => a.rank - b.rank);
  return missed[0] ?? null;
}

// Small fixed steps toward the target. Never lowers a target.
export function suggestionFor(goal, ev) {
  const name = goal.label ?? goal.id;
  switch (goal.type) {
    case "duration": {
      if (ev.value === 0) return `Start small: try ${fmtMins(15)} of ${name} tomorrow.`;
      return `Good start with ${fmtMins(ev.value)} of ${name}. Try ${fmtMins(ev.value + step(ev.gap, TIME_STEP))} tomorrow.`;
    }
    case "quantity": {
      const unit = goal.unit ? ` ${goal.unit}` : "";
      const half = ev.value >= goal.target / 2 ? "You're halfway there! " : "";
      const next = ev.value + step(ev.gap, QTY_STEP);
      return `${half}Try ${next}${unit} of ${name} tomorrow.`;
    }
    case "limit": {
      const cut = step(ev.gap, TIME_STEP);
      return `Try keeping ${name} to ${fmtMins(ev.value - cut)} tomorrow, ${fmtMins(cut)} less than today.`;
    }
    case "deadline": {
      if (ev.gap == null) return `Try to be in bed by ${goal.target} tonight.`;
      const earlier = step(ev.gap, TIME_STEP);
      const aim = formatClock(toMinutes(goal.target) + ev.gap - earlier);
      return `Try ${name} ${fmtMins(earlier)} earlier tonight. Aim for ${aim}.`;
    }
    case "yesno":
      return `Just one thing tomorrow: ${name}.`;
  }
}

// Biggest overrun in minutes across time-based goals (for the report only).
export function topLeak(goals, evaluations) {
  let best = null;
  for (const g of goals) {
    if (!["duration", "limit", "deadline"].includes(g.type)) continue;
    const ev = evaluations[g.id];
    if (ev.status === "missed" && ev.gap != null && (!best || ev.gap > best.minutes)) {
      best = { id: g.id, minutes: ev.gap };
    }
  }
  return best;
}
