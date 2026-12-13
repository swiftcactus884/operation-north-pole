export type Report = {
  reason: "gifts" | "frozen";
  throws: number;
  hits: number;
  knockouts: number;
  gifts: number;
  freezes: number;
  peak: number;
  seconds: number;
  score: number;
};
export function review(r: Report) {
  const accuracy = r.throws ? Math.round((100 * r.hits) / r.throws) + "%" : "—";
  const time =
    Math.floor(r.seconds / 60) +
    ":" +
    String(Math.floor(r.seconds % 60)).padStart(2, "0");
  const verdict =
    r.reason === "gifts"
      ? r.knockouts >= 5
        ? "Gross Misconduct"
        : "Catastrophic Logistics Failure"
      : r.peak === 5
        ? "Excessive Festive Violence"
        : "Repeated Refrigeration";
  return { accuracy, time, verdict };
}
export function showReport(r: Report, parts: number, best: number) {
  const { accuracy, time, verdict } = review(r);
  const rows = [
    ["Employee", "Elf #2026"],
    ["Department", "Excessive Engineering"],
    ["Snowballs thrown", r.throws],
    ["Successful hits", r.hits],
    ["Accuracy", accuracy],
    ["Elves knocked out", r.knockouts],
    ["Presents dropped", r.gifts],
    ["Times frozen", r.freezes],
    ["Peak Naughty List level", r.peak + "/5"],
    ["Time avoiding work", time],
    ["Puzzle parts solved", parts + "/2"],
    ["Final score", r.score.toLocaleString("en-GB")],
    ["Personal best", best.toLocaleString("en-GB")],
  ];
  document.getElementById("finalScore")!.innerHTML = rows
    .map(([k, v]) => "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>")
    .join("");
  document.getElementById("finding")!.textContent = verdict;
  document.getElementById("memo")!.textContent =
    r.reason === "gifts"
      ? "Your position has been outsourced to a Python script."
      : r.peak === 5
        ? "Security has confiscated your mittens."
        : "Your transfer to Cold Storage has been approved.";
}
