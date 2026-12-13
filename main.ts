import { showReport } from "./report";
import { createFinale } from "./finale";
import * as T from "three";
import { example, solve } from "./solver";
import { el, canvas, banner, sound, titles, save, award, toast } from "./ui";
import { workshop, V } from "./models";
import * as game from "./city";
banner();
const solved = new Set<number>();
try {
  for (const p of [1, 2])
    if (sessionStorage.getItem("solved-" + p)) solved.add(p);
} catch {}
let stamped = false;
const input = el("ids") as HTMLTextAreaElement,
  menu = el("menu") as HTMLDialogElement,
  world = canvas("world");
let mode = "loading",
  clock = 0,
  t = 0,
  photo = false,
  active = false;
let part: 1 | 2 = 1;
for (const choice of [1, 2] as const) {
  el("part" + choice).onclick = () => {
    if (choice === part) return;
    part = choice;
    for (const n of [1, 2])
      el("part" + n).setAttribute("aria-pressed", String(n === part));
    el("objective").textContent =
      part === 1 ? "DAY 01 · THREE MOST COMMON" : "DAY 01 · THREE LEAST COMMON";
    el("error").textContent = "";
    if (!el("result").hidden) {
      el("result").hidden = true;
      el("entry").hidden = false;
      view("desk");
      el("solve").click();
    }
  };
}
let result: ReturnType<typeof solve>,
  duration = 0;
function view(m: string) {
  mode = m;
  el("ending").hidden = m !== "ending";
  updateMouse();
  clock = 0;
  el("terminal").hidden = !["desk", "compute"].includes(m);
  el("film").hidden = !["loading", "intro", "compute", "train"].includes(m);
  el("settings").hidden = m !== "desk";
  el("hud").hidden = m !== "play" || photo;
  if (m !== "play") {
    if (document.pointerLockElement) document.exitPointerLock();
    game.keys.clear();
  }
  if (m === "desk" && !el("result").hidden) stats();
  el("film").classList.toggle("compact", m === "compute");
  if (m === "loading") el("caption").textContent = "Compiling Christmas…";
  if (m === "intro") el("caption").textContent = "Operation North Pole";
}
function stats() {
  el("stats").textContent =
    result.ms.toFixed(3) +
    " ms compute · " +
    duration.toFixed(1) +
    " s film · 0% restraint";
}
input.oninput = () => {
  el("count").textContent =
    (input.value.match(/\S+/g)?.length || 0) + " RECORDS";
  el("error").textContent = "";
};
el("sample").onclick = () => {
  input.value = example;
  input.dispatchEvent(new Event("input"));
};
function celebrate() {
  duration = 0;
  stats();
  el("bars").innerHTML = result.winners
    .map(
      ([n, f]) =>
        '<div style="--w:' +
        (100 * f) / Math.max(...result.winners.map(([, count]) => count)) +
        '%">#' +
        n +
        "　× " +
        f +
        "</div>",
    )
    .join("");
  game.manifest(result.winners.map(([id]) => String(id)));
  if (active) view("compute");
}
el("solve").onclick = () => {
  try {
    result = solve(input.value, part);
  } catch (e) {
    el("error").textContent = (e as Error).message;
    return;
  }
  el("entry").hidden = true;
  el("result").hidden = false;
  el("answer").textContent = result.answer;
  solved.add(part);
  try {
    sessionStorage.setItem("solved-" + part, "1");
  } catch {}
  award(0);
  if (result.ms < 10) award(1);
  celebrate();
};
el("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(result.answer);
    toast("Answer copied");
  } catch {
    const r = document.createRange();
    r.selectNodeContents(el("answer"));
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(r);
    toast("Press Ctrl+C to copy");
  }
};
el("replay").onclick = celebrate;
el("again").onclick = () => {
  view("desk");
  el("entry").hidden = false;
  el("result").hidden = true;
  input.focus();
  input.select();
};
el("skip").onclick = () => view("desk");
el("leave").onclick = () => {
  if (!game.ready) {
    toast(active ? "Northport is loading…" : "City requires WebGL 2");
    return;
  }
  view("leave");
  capture();
  award(2);
};
el("retry").onclick = () => {
  game.startRound();
  view("play");
  void capture();
};
el("deskReturn").onclick = () => view("desk");
const goals = [
  "Solve Day 1.",
  "Solve in under 10 milliseconds.",
  "Leave the workstation.",
  "Hit an elf with a snowball.",
  "Reach Naughty List level 5 in one fight.",
  "Visit the depot and park after leaving the workshop.",
  "Spend ten minutes exploring.",
];
function pause() {
  if (menu.open) {
    menu.close();
    return;
  }
  document.exitPointerLock?.();
  game.keys.clear();
  el("travel").hidden = mode !== "play";
  if (mode === "play") game.drawMap(true);
  el("best").textContent =
    "High score　" +
    save.best +
    "　•　Achievements " +
    save.badges.length +
    "/7";
  el("awards").innerHTML = titles
    .map((s, i) => {
      const done = save.badges.includes(i);
      return (
        '<div class="badge"><b>' +
        s +
        '</b><span class="' +
        (done ? "earned" : "") +
        '">' +
        (done ? "★ Achieved" : "☆ Locked") +
        "</span><small>" +
        goals[i] +
        "</small></div>"
      );
    })
    .join("");
  el("blocked").hidden = true;
  menu.showModal();
  menu.scrollTop = 0;
  updateMouse();
}
el("settings").onclick = pause;
let limited = false,
  lockTimer = 0;
const locked = () => document.pointerLockElement === world;
const url = el("gameurl") as HTMLInputElement;
url.value = location.href;
el("copyurl").onclick = async () => {
  try {
    await navigator.clipboard.writeText(url.value);
    el("copyurl").textContent = "Copied";
  } catch {
    url.select();
  }
};
el("limited").onclick = () => {
  limited = true;
  menu.close();
  updateMouse();
};
function roaming() {
  return mode === "play" && !photo && !menu.open;
}
function updateMouse() {
  world.style.cursor = locked() ? "none" : "";
}
function denied() {
  if (locked() || limited || !roaming()) return;
  pause();
  el("blocked").hidden = false;
  menu.scrollTop = 0;
}
async function capture() {
  limited = false;
  if (locked()) return;
  clearTimeout(lockTimer);
  lockTimer = window.setTimeout(denied, 1800);
  try {
    world.focus({ preventScroll: true });
    if (!world.requestPointerLock) return denied();
    await world.requestPointerLock();
  } catch {
    denied();
  }
}
world.tabIndex = -1;
document.addEventListener("pointerlockerror", denied);
function resume() {
  menu.close();
  updateMouse();
  if (mode === "play") capture();
}
el("close").onclick = resume;
el("resume").onclick = resume;
menu.oncancel = (event) => {
  if (mode === "play") event.preventDefault();
};
for (const name of Object.keys(game.places)) {
  let b = document.createElement("button");
  b.textContent = name;
  b.onclick = () => {
    game.travel(name);
    resume();
  };
  el("places").append(b);
}
function togglePhoto() {
  photo = !photo;
  updateMouse();
  if (photo) document.exitPointerLock?.();
  else capture();
  el("hud").hidden = photo;
  el("toast").hidden = true;
}
el("photo").onclick = () => {
  menu.close();
  togglePhoto();
};
window.onkeydown = (e) => {
  if (menu.open || e.repeat) return;
  if (mode === "play") {
    if (e.code === "KeyP") {
      togglePhoto();
      return;
    }
    if (e.code === "Escape" || e.code === "KeyM") {
      if (photo) {
        photo = false;
        el("hud").hidden = false;
      }
      e.preventDefault();
      pause();
      return;
    }
    if (photo) return;
    if (e.code === "KeyR" || (e.code === "KeyE" && game.interact())) {
      view("desk");
      return;
    }
    game.keys.add(e.code);
  } else if (e.key === "Escape") {
    if (mode === "desk") pause();
    else view("desk");
  }
};
window.onkeyup = (e) => game.keys.delete(e.code);
window.onblur = () => {
  updateMouse();
  game.keys.clear();
};
world.oncontextmenu = (e) => e.preventDefault();
window.addEventListener(
  "mousedown",
  (e) => {
    if (menu.open || photo || !(mode === "play" || mode === "leave")) return;
    if (!locked() && !limited) {
      void capture();
      return;
    }
    if (e.button === 0 && roaming()) game.fire(camera);
  },
  true,
);
window.onmousemove = (e) => {
  if (roaming() && (locked() || limited)) game.turn(e.movementX, e.movementY);
};
document.addEventListener("pointerlockchange", () => {
  clearTimeout(lockTimer);
  if (
    locked() &&
    (menu.open || photo || (mode !== "play" && mode !== "leave"))
  ) {
    document.exitPointerLock();
    return;
  }
  updateMouse();
  if (!document.pointerLockElement && mode === "play" && !menu.open && !photo)
    pause();
});
const camera = new T.PerspectiveCamera(54, 1, 0.04, 850);
function boot() {
  const renderer = new T.WebGLRenderer({ canvas: world, antialias: true });
  const finale = createFinale();
  const { room, chair, hero, flame, snowfall } = workshop();
  let low = navigator.hardwareConcurrency < 5;
  function resize() {
    world.classList.toggle("rich", !low);
    camera.aspect = innerWidth / innerHeight;
    renderer.setPixelRatio(low ? 0.78 : Math.min(1.5, devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight);
  }
  window.onresize = resize;
  resize();
  active = true;
  view("loading");
  game
    .load()
    .then(() => {
      if (mode === "loading") view("intro");
    })
    .catch((e) => {
      console.error(e);
      view("desk");
      toast("Northport failed to load. Reload to retry.");
    });
  let previous = performance.now(),
    frames = 0,
    slow = 0;
  function draw(now: number) {
    requestAnimationFrame(draw);
    const real = (now - previous) / 1000;
    previous = now;
    if (menu.open || document.hidden) return;
    if (
      !low &&
      frames++ > 20 &&
      (slow = Math.max(0, slow + (real > 0.037 ? 1 : -1))) > 30
    ) {
      low = true;
      resize();
    }
    const dt = Math.min(0.064, real);
    clock += Math.min(real, 0.25);
    t += dt;
    if (mode === "loading") {
      if (clock > 1.2)
        el("caption").textContent = "Allocating additional reindeer…";
      if (clock > 4) view("desk");
    }
    if (mode === "intro" && clock > 4.6) view("desk");
    if (mode === "compute") {
      duration += real;
      el("caption").textContent = [
        "Indexing the nice list…",
        "Consulting the Ministry of Crates…",
        "Deploying railway infrastructure…",
      ][Math.min(2, Math.floor(clock * 1.35))];
      if (Math.floor(clock * 13) !== Math.floor((clock - real) * 13))
        sound("tap");
      if (clock > 2.3) view(game.ready ? "train" : "desk");
    }
    if (mode === "train") {
      duration += real;
      el("caption").textContent =
        clock < 3.2
          ? "Loading priority cargo…"
          : "Christmas saved　★　" + result.answer;
      if (clock > 6.8) view("desk");
    }
    if (mode === "leave" && clock > 1.45) {
      game.startRound();
      view("play");
      if (!locked()) denied();
    }
    if (mode === "ending") {
      el("verdict").textContent =
        clock < 2.25
          ? "Santa has checked the list twice…"
          : "Game over • Return to sender";
      el("endActions").hidden = clock < 2.95;
      el("verdict").hidden = clock >= 2.95;
      el("ending").classList.toggle("issued", clock >= 2.95);
      if (clock >= 3.61 && !stamped) {
        sound("stamp");
        stamped = true;
      }
      finale(renderer, camera, clock, dt);
      return;
    }
    const outside = ["intro", "train", "play"].includes(mode);
    camera.fov = outside
      ? 58
      : (2 * Math.atan(Math.max(0.51, 0.613 / camera.aspect)) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    if (!outside) {
      const a = mode === "leave" ? Math.min(1, clock) : 0;
      camera.position.set(-a * 1.4, 2.4 + a * 0.75, 4 + a * 1.7);
      camera.lookAt(-a * 1.6, 2.4 - 0.98 * a, 0);
      chair.position.z = 1.57 + a * 0.86;
      hero.obj.position.set(
        -1.69 - 0.43 * a,
        0.25 * (1 - a),
        1.52 + 0.4 * a + Math.max(0, clock - 0.8) * a * 3,
      );
      hero.obj.rotation.y = 2.37 - 2.4 * a;
      hero.pose(t, dt, a, 1 - a, mode === "compute" ? 1 : 0);
      for (let f of snowfall.children) {
        f.position.y -= dt * 1.3;
        if (f.position.y < 0) f.position.y += 6;
      }
      flame.scale.y = 1 + 0.15 * Math.sin(t * 17);
      world.style.opacity = String(
        mode === "leave"
          ? Math.min(1, (1.45 - clock) * 3)
          : mode === "desk"
            ? Math.min(1, 0.4 + clock * 4)
            : 1,
      );
      renderer.render(room, camera);
      return;
    }
    world.style.opacity = String(
      mode === "play"
        ? Math.min(1, clock * 3)
        : mode === "intro"
          ? Math.min(1, (4.6 - clock) * 3)
          : 1,
    );
    if (mode === "intro") {
      const a = clock / 4.6,
        b = (1 - a) ** 2;
      const { x, z } = game.workshopSite;
      camera.position.set(x + (-58 - x) * b, 3 + 83 * b, z - 6 - 67 * b);
      camera.lookAt(
        x * Math.pow(a, 4),
        2 + 8 * b,
        155 + (z - 155) * Math.pow(a, 6),
      );
    } else if (mode === "train") {
      const d = Math.max(0, clock - 3.2) ** 2 * 2.5;
      camera.position.set(4 + d * 0.73, 5 + d * 0.18, 173 + d * 0.4);
      camera.lookAt(-2 + d, 3 + d * 0.13, 155);
    } else if (photo) {
      const offset = new V(0, 2.6, 5).applyAxisAngle(new V(0, 1, 0), t * 0.32);
      camera.position.copy(game.pos).add(offset);
      camera.lookAt(game.pos.clone().add(new V(0, 1, 0)));
    } else {
      if (!locked() && !limited) return;
      const end = game.play(t, dt, camera);
      if (end) {
        view("ending");
        el("toast").hidden = true;
        el("endActions").hidden = true;
        stamped = false;
        showReport(end, solved.size, save.best);
      }
    }
    game.weather(
      t,
      dt,
      camera,
      mode === "train" ? clock : -1,
      low,
      solved.size === 2,
    );
    renderer.render(game.city, camera);
  }
  requestAnimationFrame(draw);
}
try {
  boot();
} catch (e) {
  console.error(e);
  view("desk");
  toast("3D unavailable • Solver online");
}
