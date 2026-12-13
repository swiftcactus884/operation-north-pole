import { test, expect } from "vitest";
import { solve, example } from "./solver";
test("Dusty Shed", () => {
  const r = solve(example.replaceAll("\n", "\r\n\r\n"));
  expect(r.answer).toBe("186276");
  expect(r.winners).toEqual([
    [57n, 6],
    [43n, 5],
    [76n, 4],
  ]);
});
test("exact", () =>
  expect(solve("9007199254740993\n02\n3").answer).toBe("54043195528445958"));
for (const input of ["", "1\n2", "1\n2\n3\n4", "1\n2\n3.1"])
  test("reject " + input, () => expect(() => solve(input)).toThrow());

test("Part 2 ranks by ascending frequency", () => {
  const result = solve(example, 2);
  expect(result.winners).toEqual([
    [55n, 1],
    [45n, 2],
    [78n, 3],
  ]);
  expect(result.answer).toBe("193050");
});
test("Part 2 rejects ties at the cutoff", () =>
  expect(() => solve("1\n2\n3\n3\n4\n4", 2)).toThrow(/Tie/));
