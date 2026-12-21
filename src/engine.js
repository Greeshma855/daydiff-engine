import { evaluateGoal } from "./evaluate.js";
import { pickFix, suggestionFor, topLeak } from "./suggest.js";

export const ALL_MET = "All goals met today. Keep the same plan tomorrow!";

export function buildReport(goals, log) {
  if (!log) return { skipped: true, results: [], metCount: 0, topLeak: null, suggestion: null };
  const ranks = new Set(goals.map((g) => g.rank));
  if (ranks.size !== goals.length) throw new Error("Each goal needs a unique rank");

  const evaluations = {};
  for (const g of goals) evaluations[g.id] = evaluateGoal(g, log.values?.[g.id]);

  const fixGoal = pickFix(goals, evaluations);
  return {
    date: log.date,
    skipped: false,
    results: goals.map((g) => evaluations[g.id]),
    metCount: Object.values(evaluations).filter((e) => e.status === "met").length,
    topLeak: topLeak(goals, evaluations),
    fixGoalId: fixGoal?.id ?? null,
    suggestion: fixGoal ? suggestionFor(fixGoal, evaluations[fixGoal.id]) : ALL_MET,
  };
}
