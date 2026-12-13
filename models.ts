import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export const V = T.Vector3,
  loader = new GLTFLoader(),
  cache = new Map<string, Promise<T.Group>>();
export function add<A extends T.Object3D>(
  p: T.Object3D,
  a: A,
  x = 0,
  y = 0,
  z = 0,
) {
  p.add(a);
  a.position.set(x, y, z);
  return a;
}
export function group(p: T.Object3D, x = 0, y = 0, z = 0) {
  return add(p, new T.Group(), x, y, z);
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 12, 8),
  mats = new Map<string, T.Material>();
function mesh(
  p: T.Object3D,
  g: T.BufferGeometry,
  c: string,
  x: number,
  y: number,
  z: number,
) {
  if (!mats.has(c))
    mats.set(
      c,
      c.startsWith("!")
        ? new T.MeshBasicMaterial({ color: c.slice(1) })
        : new T.MeshStandardMaterial({ color: c, roughness: 0.76 }),
    );
  return add(p, new T.Mesh(g, mats.get(c)), x, y, z);
}
export function box(
  p: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  const o = mesh(
    p,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : cube,
    c,
    x,
    y,
    z,
  );
  if (!r) o.scale.set(w, h, d);
  return o;
}
export function ball(
  p: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
) {
  let o = mesh(p, sphere, c, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
export function prop(
  p: T.Object3D,
  name: string,
  x: number,
  y: number,
  z: number,
  height: number,
  rot = 0,
) {
  const root = group(p, x, y, z);
  root.rotation.y = rot;
  if (!cache.has(name))
    cache.set(
      name,
      loader.loadAsync("./" + name + ".gltf").then((a) => a.scene),
    );
  cache
    .get(name)!
    .then((model) => {
      const a = model.clone(),
        b = new T.Box3().setFromObject(a),
        s = height / b.getSize(new V()).y;
      a.position.sub(b.getCenter(new V()));
      a.position.y += height / s / 2;
      root.add(a);
      root.scale.setScalar(s);
    })
    .catch(console.warn);
  return root;
}
export function elf(p: T.Object3D, color = "#138655", skin = "#ffa978") {
  const obj = group(p),
    body = group(obj, 0, 0.63),
    head = group(body, 0, 0.59),
    legs: T.Group[] = [],
    arms: T.Group[] = [];
  const shade = add(
    obj,
    new T.Mesh(
      new T.CircleGeometry(0.5, 18),
      new T.MeshBasicMaterial({
        color: 0x15152b,
        transparent: true,
        opacity: 0.29,
        depthWrite: false,
      }),
    ),
    0,
    0.013,
    0,
  );
  shade.rotation.x = -Math.PI / 2;
  const fur = "#fff1cd",
    boot = "#49212a",
    red = "#ca1837";
  ball(body, color, 0, 0.14, 0, 0.36, 0.445, 0.28);
  ball(body, boot, 0, 0.05, 0, 0.368, 0.091, 0.287);
  box(body, "#ffc135", 0, 0.05, 0.29, 0.16, 0.12, 0.04);
  ball(body, red, 0, 0.45, 0, 0.36, 0.12, 0.32);
  box(body, red, 0.22, 0.27, 0.23, 0.115, 0.4, 0.06).rotation.z = 0.25;
  ball(head, skin, 0, 0.12, 0, 0.43, 0.39, 0.38);
  ball(head, "#7c3222", 0, 0.19, -0.13, 0.455, 0.39, 0.32);
  ball(head, "#ff8056", 0, 0.065, 0.38, 0.09, 0.075, 0.07);
  for (const s of [-1, 1]) {
    ball(head, skin, s * 0.448, 0.144, 0, 0.2, 0.098, 0.084).rotation.z =
      s * 0.6;
    ball(
      head,
      "#f68269",
      s * 0.46,
      0.14,
      0.062,
      0.096,
      0.05,
      0.034,
    ).rotation.z = s * 0.6;
    ball(head, boot, s * 0.162, 0.133, 0.35, 0.039, 0.064, 0.03);
    ball(head, fur, s * 0.154, 0.157, 0.376, 0.011);
    ball(head, "#ff8267", s * 0.241, 0.025, 0.292, 0.068, 0.034, 0.035);
    for (let i = 0; i < 3; i++)
      ball(
        head,
        "#873c23",
        s * (0.35 - i * 0.13),
        0.3 + i * 0.024,
        0.18 + i * 0.065,
        0.107,
        0.116,
        0.088,
      );
    let leg = group(body, s * 0.155, -0.13);
    legs.push(leg);
    for (let i = 0; i < 4; i++)
      ball(leg, i % 2 ? fur : red, 0, -i * 0.088, 0, 0.103, 0.1, 0.104);
    ball(leg, boot, 0, -0.389, 0.065, 0.136, 0.127, 0.21);
    ball(leg, boot, 0, -0.35, 0.242, 0.078, 0.092, 0.08);
    let arm = group(body, s * 0.332, 0.34);
    arms.push(arm);
    ball(arm, color, 0, -0.175, 0, 0.115, 0.253, 0.13);
    ball(arm, fur, 0, -0.365, 0, 0.124, 0.08, 0.135);
    ball(arm, red, 0, -0.464, 0, 0.122, 0.136, 0.143);
  }
  for (let i = -3; i <= 3; i++)
    ball(head, boot, i * 0.019, -0.047 + i * i * 0.002, 0.344, 0.013);
  const hat = group(head, 0, 0.346);
  mesh(
    hat,
    new T.CylinderGeometry(0.195, 0.475, 0.5, 16),
    color,
    -0.047,
    0.25,
    0,
  ).rotation.z = 0.19;
  mesh(
    hat,
    new T.ConeGeometry(0.21, 0.51, 16),
    color,
    -0.31,
    0.567,
    0,
  ).rotation.z = 1.25;
  ball(hat, fur, -0.572, 0.634, 0, 0.14);
  for (let i = 0; i < 20; i++)
    ball(
      hat,
      fur,
      0.43 * Math.sin(i * 0.314),
      0,
      0.42 * Math.cos(i * 0.314),
      0.107,
      0.119,
      0.104,
    );
  ball(hat, "#ffbf2a", 0, 0.185, 0.389, 0.071);
  let fire = 0,
    hit = 0;
  return {
    obj,
    body,
    shoot() {
      fire = 0.35;
    },
    hurt() {
      hit = 0.34;
    },
    pose(
      t: number,
      dt: number,
      walk = 0,
      sit = 0,
      type = 0,
      jump = 0,
      carrying = false,
    ) {
      fire = Math.max(0, fire - dt);
      hit = Math.max(0, hit - dt);
      shade.visible = !jump && !sit;
      body.position.y =
        0.63 +
        Math.sin(t * 3) * 0.012 +
        walk * Math.abs(Math.sin(t * 11)) * 0.057;
      head.rotation.y = 0.14 * Math.sin(t * 2);
      head.rotation.x = 0.06 * Math.sin(t * 3) + type * 0.1 * Math.sin(t * 23);
      body.rotation.z = hit * Math.sin(t * 35);
      body.rotation.x = -fire * 0.4 + walk * 0.12;
      for (let i = 0; i < 2; i++) {
        let swing = Math.sin(t * 11 + i * Math.PI) * walk;
        legs[i].rotation.x = -sit * 1.45 + swing * 0.81 - jump * (i ? 0.3 : 1);
        if (carrying) {
          arms[i].rotation.set(-1.03, 0, i ? -0.14 : 0.14);
          continue;
        }
        arms[i].rotation.x =
          -swing * 0.67 -
          sit * 1.42 +
          type * 0.25 * Math.sin(t * 32 + i * 3) -
          (i ? fire * 6 : 0);
        arms[i].rotation.z = (i ? 1 : -1) * (0.11 + jump * 0.95);
      }
    },
  };
}
export function lights(p: T.Scene) {
  add(p, new T.HemisphereLight(0xfff3ea, 0x9572ac, 1.65));
  return add(p, new T.DirectionalLight(0xffdeb5, 2.05), 5, 10, 6);
}
export function workshop() {
  const room = new T.Scene();
  room.background = new T.Color("#173f66");
  lights(room);
  add(room, new T.PointLight(0xff8c35, 38, 10), -2, 3, 2);
  add(room, new T.PointLight(0x57ffd3, 6, 5), 0, 2, 0.45);
  const wood = "#853f29",
    dark = "#4d2420";
  for (let i = 0; i < 17; i++) {
    for (let s of [-1, 1])
      box(room, wood, s * 4.55, i * 0.37, -2, 5, 0.354, 0.3, 0.025);
    box(room, dark, 0, -0.08, i * 0.52 - 2, 14, 0.13, 0.51);
  }
  for (let x = -2; x <= 2; x += 1) box(room, dark, x, 3, -2, 0.105, 6, 0.23);
  for (let i = 0; i < 22; i++)
    box(
      room,
      "#234366",
      Math.random() * 16 - 8,
      1,
      -6 - Math.random() * 4,
      1,
      Math.random() * 6,
      1,
    );
  const snowfall = group(room);
  for (let i = 0; i < 140; i++)
    ball(
      snowfall,
      "!#e0faff",
      Math.random() * 11 - 5.5,
      Math.random() * 6,
      -3 - Math.random() * 2,
      0.016,
    );
  box(room, wood, 0, 0.598, 0.43, 8, 0.195, 2.7, 0.055);
  for (let i = 0; i < 10; i++)
    box(room, "#643222", 0, 0.697, i * 0.25 - 0.78, 8, 0.006, 0.01);
  box(room, "#293239", 0, 0.78, 0, 1.63, 0.14, 0.7, 0.06);
  box(room, "#212b31", 0, 1, 0, 0.46, 0.6, 0.22);
  box(room, "#b33730", 0, 2.4, -0.215, 4.46, 3.12, 0.36, 0.14);
  box(room, "#f0ce92", 0, 2.4, -0.124, 4.37, 3.02, 0.22, 0.1);
  box(room, "#19272a", 0, 2.4, -0.06, 4.22, 2.86, 0.118, 0.052);
  ball(room, "!#77ffbd", 1.9, 0.96, 0.007, 0.026);
  box(room, "#311f21", -0.21, 0.76, 1.24, 2.32, 0.12, 0.77, 0.045);
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 5; j++)
      box(
        room,
        i === 13 ? "#cd352f" : j % 2 ? "#efd6ad" : "#ffe7bf",
        i * 0.158 - 1.24,
        0.84,
        0.956 + j * 0.14,
        0.142,
        0.069,
        0.123,
      );
  prop(room, "hot_chocolate_decorated", 1.39, 0.7, 1.06, 0.66, -0.7);
  prop(room, "christmas_tree_decorated", 3.12, 0.02, -0.4, 4.32);
  for (let i = 0; i < 6; i++)
    prop(
      room,
      i % 2 ? "present_A_red" : "present_B_green",
      2.35 + i * 0.29,
      0.7,
      0.86 + Math.sin(i) * 0.36,
      0.48 + i * 0.035,
      i,
    );
  prop(room, "lantern_decorated", -2.58, 0.7, 0.27, 1);
  prop(room, "wreath", -3.3, 3.36, -1.71, 1.34);
  box(room, "#89392c", -3.5, 1, -1.41, 2.5, 2, 0.72);
  box(room, "#341c24", -3.5, 0.85, -0.99, 1.79, 1.5, 0.16);
  box(room, dark, -3.5, 2, -1.4, 2.74, 0.2, 1.16);
  const flame = group(room, -3.5, 0.19, -0.86);
  for (let i = 0; i < 14; i++)
    ball(
      flame,
      i % 2 ? "!#ffcf52" : "!#ff6526",
      Math.sin(i) * 0.68,
      0.32,
      Math.cos(i) * 0.12,
      0.13,
      0.25 + Math.random() * 0.44,
      0.13,
    );
  add(flame, new T.PointLight(0xff580c, 14, 6), 0, 1, 0.4);
  for (let i = 0; i <= 66; i++) {
    let x = i * 0.12 - 4,
      y = 4.25 - 0.31 * Math.cos(x * 2.4);
    ball(room, dark, x, y, -0.69, 0.067, 0.026, 0.026);
    if (i % 3 === 0) {
      const c = ["#ff4943", "#ffcf56", "#4dffbb", "#fff6c7"][i % 4];
      ball(room, "!" + c, x, y - 0.09, -0.69, 0.065, 0.093, 0.065);
      if (i % 18 === 0) add(room, new T.PointLight(c, 0.28, 1), x, y, -0.69);
    }
  }
  const chair = prop(room, "chair_large_red", -1.64, 0, 1.61, 1.51, Math.PI);
  const hero = elf(room);
  hero.obj.rotation.y = 2.37;
  return { room, chair, hero, flame, snowfall };
}
