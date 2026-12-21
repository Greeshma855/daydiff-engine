import { test } from "node:test";
import assert from "node:assert/strict";
import { buildReport, ALL_MET } from "../src/engine.js";
import { evaluateGoal } from "../src/evaluate.js";
import { minutesLate } from "../src/time.js";

const G = {
  sleep: { id: "sleep", label: "sleep", type: "deadline", target: "00:00", rank: 1 },
  study: { id: "study", label: "study", type: "duration", target: 120, rank: 2 },
  water: { id: "water", label: "water", type: "quantity", target: 3, unit: "L", rank: 3 },
  chat: { id: "chat", label: "doom scrolling", type: "limit", target: 60, rank: 4 },
  meals: { id: "meals", label: "meals on time", type: "yesno", rank: 5 },
};

test("duration met and missed", () => {
  assert.equal(evaluateGoal(G.study, 150).status, "met");
  const ev = evaluateGoal(G.study, 60);
  assert.equal(ev.status, "missed");
  assert.equal(ev.gap, 60);
});

test("limit over by 120 is missed with gap 120", () => {
  const ev = evaluateGoal(G.chat, 180);
  assert.deepEqual([ev.status, ev.gap], ["missed", 120]);
});

test("quantity 1.5 of 3 L is missed", () => {
  assert.equal(evaluateGoal(G.water, 1.5).status, "missed");
});

test("yes/no false or missing is missed", () => {
  assert.equal(evaluateGoal(G.meals, false).status, "missed");
  assert.equal(evaluateGoal(G.meals, undefined).status, "missed");
});

test("midnight: 03:00 vs 00:00 is 180 min late, not 21h early", () => {
  assert.equal(minutesLate("03:00", "00:00"), 180);
});

test("before the deadline is on time", () => {
  assert.equal(minutesLate("23:30", "00:00"), 0);
});

test("night owl: 11:00 vs 22:30 target is 750 min late", () => {
  assert.equal(minutesLate("11:00", "22:30"), 750);
});

test("goal missing on a logged day counts as not done", () => {
  const r = buildReport([G.study], { date: "d", values: {} });
  assert.equal(r.results[0].status, "missed");
});

test("no log means skipped day with no suggestion", () => {
  const r = buildReport([G.study], null);
  assert.equal(r.skipped, true);
  assert.equal(r.suggestion, null);
});

test("all goals met gives the maintenance message", () => {
  const r = buildReport([G.study, G.chat], { date: "d", values: { study: 130, chat: 30 } });
  assert.equal(r.suggestion, ALL_MET);
});

test("rank wins: rank-1 goal slightly missed beats rank-4 goal badly missed", () => {
  const r = buildReport([G.sleep, G.chat], { date: "d", values: { sleep: "00:15", chat: 300 } });
  assert.equal(r.fixGoalId, "sleep");
});

test("never targets a goal that is already met", () => {
  const r = buildReport([G.study, G.chat], { date: "d", values: { study: 130, chat: 200 } });
  assert.equal(r.fixGoalId, "chat");
});

test("zero-value goal gets a start-small suggestion", () => {
  const r = buildReport([G.study], { date: "d", values: { study: 0 } });
  assert.match(r.suggestion, /Start small/);
});

test("quantity suggestion is encouraging and steps up, never down", () => {
  const r = buildReport([G.water], { date: "d", values: { water: 1.5 } });
  assert.match(r.suggestion, /halfway there/);
  assert.match(r.suggestion, /2 L/);
});

test("small fixed step: 2h over a limit suggests cutting 30 min", () => {
  const r = buildReport([G.chat], { date: "d", values: { chat: 180 } });
  assert.match(r.suggestion, /2h 30m tomorrow, 30 min less/);
});

test("small fixed step: 3h late to bed suggests 30 min earlier", () => {
  const r = buildReport([G.sleep], { date: "d", values: { sleep: "03:00" } });
  assert.match(r.suggestion, /30 min earlier tonight\. Aim for 02:30/);
});

test("step never overshoots: 10 min short suggests just 10 more", () => {
  const r = buildReport([G.study], { date: "d", values: { study: 110 } });
  assert.match(r.suggestion, /Try 2h tomorrow/);
});

test("duplicate ranks are rejected", () => {
  assert.throws(() => buildReport([G.study, { ...G.chat, rank: 2 }], { date: "d", values: {} }));
});

test("exactly one suggestion string is returned", () => {
  const r = buildReport(Object.values(G), { date: "d", values: { sleep: "02:00", study: 0, chat: 200 } });
  assert.equal(typeof r.suggestion, "string");
  assert.equal(r.fixGoalId, "sleep");
});
