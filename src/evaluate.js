import { minutesLate } from "./time.js";

// Returns { id, status, value, gap, ratio }. ratio = gap normalised by target
// (internal only, never shown to the user).
export function evaluateGoal(goal, value) {
  const base = { id: goal.id, value };
  switch (goal.type) {
    case "duration":
    case "quantity": {
      const v = value ?? 0;
      const gap = Math.max(0, goal.target - v);
      return { ...base, value: v, status: gap === 0 ? "met" : "missed", gap, ratio: gap / goal.target };
    }
    case "limit": {
      const v = value ?? 0;
      const gap = Math.max(0, v - goal.target);
      return { ...base, value: v, status: gap === 0 ? "met" : "missed", gap, ratio: gap / Math.max(goal.target, 1) };
    }
    case "deadline": {
      if (value == null) return { ...base, status: "missed", gap: null, ratio: 1 };
      const gap = minutesLate(value, goal.target);
      return { ...base, status: gap === 0 ? "met" : "missed", gap, ratio: gap / 60 };
    }
    case "yesno": {
      const met = value === true;
      return { ...base, value: met, status: met ? "met" : "missed", gap: met ? 0 : 1, ratio: met ? 0 : 1 };
    }
    default:
      throw new Error(`Unknown goal type: ${goal.type}`);
  }
}
