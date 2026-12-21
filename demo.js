import { buildReport } from "./src/engine.js";

const goals = [
  { id: "sleep", label: "sleep", type: "deadline", target: "00:00", rank: 1 },
  { id: "study", label: "internship prep", type: "duration", target: 120, rank: 2 },
  { id: "water", label: "water", type: "quantity", target: 3, unit: "L", rank: 3 },
  { id: "yoga", label: "yoga", type: "duration", target: 30, rank: 4 },
  { id: "scroll", label: "doom scrolling", type: "limit", target: 60, rank: 5 },
  { id: "meals", label: "meals on time", type: "yesno", rank: 6 },
];
const log = { date: "2026-12-20", values: { sleep: "03:00", study: 60, water: 1.5, scroll: 180, meals: true } };

const r = buildReport(goals, log);
console.log(`DayDiff report for ${r.date}: ${r.metCount}/${goals.length} goals met`);
for (const e of r.results) console.log(`  ${e.status === "met" ? "✅" : "❌"} ${e.id}`);
if (r.topLeak) console.log(`Biggest time leak: ${r.topLeak.id} (${r.topLeak.minutes} min over)`);
console.log(`Tomorrow's one fix: ${r.suggestion}`);
