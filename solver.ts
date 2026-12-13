export const example =
  "57 57 55 57 76 78 57 45 43 78 43 76 43 78 57 45 57 76 43 43 76"
    .split(" ")
    .join("\n");
export function solve(input: string, part: 1 | 2 = 1) {
  const start = performance.now(),
    counts = new Map<bigint, number>();
  let total = 0;
  for (const [i, line] of input.split(/\r?\n/).entries()) {
    const s = line.trim();
    if (!s) continue;
    if (!/^\d+$/.test(s))
      throw Error("Line " + (i + 1) + " needs one numeric container ID.");
    const id = BigInt(s);
    counts.set(id, (counts.get(id) ?? 0) + 1);
    total++;
  }
  if (counts.size < 3)
    throw Error("Enter at least three distinct IDs, one per line.");
  const top: [bigint, number][] = [];
  for (const pair of counts) {
    top.push(pair);
    top.sort((a, b) => (part === 1 ? b[1] - a[1] : a[1] - b[1]));
    top.length = Math.min(top.length, 4);
  }
  if (top[2][1] === top[3]?.[1])
    throw Error("Tie for third place. Check the input for missing IDs.");
  const winners = top.slice(0, 3),
    answer = winners.reduce((a, [id]) => a * id, 1n).toString();
  return {
    winners,
    answer,
    total,
    distinct: counts.size,
    ms: performance.now() - start,
  };
}
