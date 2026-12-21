// Clock-time helpers. Times are "HH:MM" strings.
export function toMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

// Minutes late against a deadline. Anything up to 6h BEFORE the target
// counts as on time; everything else counts as late (up to 18h).
// e.g. target 22:30 -> 01:00 = 150 late, 11:00 = 750 late, 21:00 = on time.
export function minutesLate(actual, target) {
  const diff = (toMinutes(actual) - toMinutes(target) + 1440) % 1440;
  return diff > 18 * 60 ? 0 : diff;
}

export function formatClock(mins) {
  const m = ((mins % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
