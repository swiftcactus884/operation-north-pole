import { test, expect } from "vitest";
import { review, type Report } from "./report";
const round: Report = {
  reason: "frozen",
  hits: 27,
  throws: 48,
  knockouts: 8,
  gifts: 0,
  peak: 4,
  seconds: 872.9,
  score: 4500,
  freezes: 3,
};
test("frozen review", () =>
  expect(review(round)).toEqual({
    verdict: "Repeated Refrigeration",
    accuracy: "56%",
    time: "14:32",
  }));
test("no throws and high escalation", () =>
  expect(review({ ...round, peak: 5, throws: 0, hits: 0 })).toMatchObject({
    accuracy: "—",
    verdict: "Excessive Festive Violence",
  }));
test("gift verdicts", () => {
  const lost = { ...round, reason: "gifts" as const, gifts: 10 };
  expect(review(lost).verdict).toBe("Gross Misconduct");
  expect(review({ ...lost, knockouts: 4 }).verdict).toBe(
    "Catastrophic Logistics Failure",
  );
});
