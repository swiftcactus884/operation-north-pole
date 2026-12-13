export const el = (id: string) => document.getElementById(id)!;
export const canvas = (id: string) => el(id) as HTMLCanvasElement;
export function banner() {
  const c = canvas("art").getContext("2d")!;
  function r(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  const g = c.createLinearGradient(130, 0, 320, 0);
  g.addColorStop(0, "#093739");
  g.addColorStop(1, "#226777");
  c.fillStyle = g;
  c.fillRect(0, 0, 320, 56);
  for (let i = 0; i < 120; i++)
    r("#9eeddb", Math.random() * 320, Math.random() * 53, 1, 1);
  c.fillStyle = "#ffdf95";
  c.beginPath();
  c.arc(264, 17, 11, 0, 7);
  c.fill();
  for (let x = 150; x < 320; x++) {
    let y = 36 + Math.sin(x * 0.12) * 4 + Math.sin(x * 0.38);
    r("#317584", x, y, 1, 20);
  }
  for (let i = 0; i < 18; i++) {
    let x = 160 + i * 10,
      h = 8 + ((i * 17) % 21);
    for (let j = 0; j < h; j++) {
      let a = Math.floor(((j % 8) + j) / 4);
      r(j % 8 < 2 ? "#a4dbd5" : "#0c454a", x - a, 45 - h + j, 2 * a + 1, 1);
    }
  }
  r("#c3f4e4", 0, 50, 320, 6);
  r("#458790", 0, 52, 320, 1);
  for (let i = 0; i < 3; i++) {
    let x = 182 + i * 26;
    r("#401e2d", x, 36, 24, 11);
    r("#e23f37", x, 37, 24, 8);
    r("#ffcb73", x + 2, 37, 2, 8);
    r("#ffe6a3", x + 6, 37, 10, 8);
    r("#ffcb73", x + 18, 37, 2, 8);
    r("#fff5dd", x - 1, 34, 26, 2);
  }
  r("#c83633", 260, 26, 16, 21);
  r("#ffe7a4", 264, 29, 8, 9);
  r("#fff3ce", 258, 24, 20, 3);
  r("#081e2d", 276, 34, 20, 12);
  r("#081e2d", 288, 28, 6, 9);
  r("#19202c", 286, 26, 10, 3);
  r("#ffd459", 295, 35, 3, 6);
  r("#e23930", 259, 44, 41, 3);
  for (let i = 0; i < 9; i++) {
    let x = 186 + i * 13;
    r("#341b2c", x - 3, 45, 7, 6);
    r("#ffb641", x - 1, 46, 3, 3);
  }
  for (let i = 0; i < 11; i++)
    r(
      "#c7e9da",
      290 - i * 4,
      22 - i * 1.6 + Math.sin(i * 1.3) * 2,
      5 + i,
      3 + i / 3,
    );
}
let ac: AudioContext,
  muted = false;
const volume = (id: string) =>
  muted ? 0 : Number((el(id) as HTMLInputElement).value) / 100;
window.addEventListener("pointerdown", () => {
  ac ??= new AudioContext();
  void ac.resume();
});
el("mute").onclick = () => {
  muted = !muted;
  el("mute").innerText = muted ? "Unmute" : "Mute";
};
export function sound(kind: string) {
  if (!ac || !volume("fx")) return;
  const dur = kind === "whistle" ? 1 : kind === "tap" ? 0.033 : 0.135;
  const g = ac.createGain(),
    now = ac.currentTime;
  g.connect(ac.destination);
  g.gain.value = (kind === "stamp" ? 0.85 : 0.24) * volume("fx");
  g.gain.exponentialRampToValueAtTime(0.00001, now + dur);
  if (kind === "whistle") {
    for (const f of [690, 880]) {
      let o = ac.createOscillator();
      o.frequency.value = f;
      o.connect(g);
      o.start();
      o.stop(now + dur);
    }
  } else {
    let b = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate),
      data = b.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    let s = ac.createBufferSource(),
      filter = ac.createBiquadFilter();
    filter.frequency.value =
      kind === "stamp"
        ? 390
        : kind === "step"
          ? 600
          : kind === "tap"
            ? 3000
            : 1600;
    s.buffer = b;
    s.connect(filter);
    filter.connect(g);
    s.start();
  }
}
// J. Pierpont, The One Horse Open Sleigh (1857), simplified chorus melody.
let beat = 0;
const tune = "EEE EEE EGCDE   FFFFFEEEEDDED G EEE EEE EGCDE   FFFFFEEEGGFDC   ";
setInterval(() => {
  if (!ac || !volume("music") || document.hidden) return;
  const note = tune[beat++ % tune.length];
  if (note === " ") return;
  const o = ac.createOscillator(),
    g = ac.createGain();
  o.frequency.value = [523, 587, 659, 698, 784]["CDEFG".indexOf(note)];
  g.gain.value = 0.1 * volume("music");
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.4);
  o.connect(g);
  g.connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + 0.41);
}, 213);
let timer = 0;
export function toast(s: string) {
  clearTimeout(timer);
  el("toast").textContent = s;
  el("toast").hidden = false;
  timer = window.setTimeout(() => (el("toast").hidden = true), 2400);
}
export const titles = [
  "Hello World",
  "O(n) Christmas",
  "Scope Creep",
  "Production Incident",
  "Technical Debt",
  "Full Stack Developer",
  "I Should Be Coding",
];
export let save = { badges: [] as number[], best: 0 };
try {
  Object.assign(save, JSON.parse(localStorage.getItem("northport") || "{}"));
} catch {}
export function award(i: number, score = 0) {
  if (i >= 0 && !save.badges.includes(i)) {
    save.badges.push(i);
    toast("★ Achieved · " + titles[i]);
  }
  save.best = Math.max(save.best, score);
  try {
    localStorage.setItem("northport", JSON.stringify(save));
  } catch {}
}
