import { decorate } from "./decorations";
import { effects } from "./effects";
import { dialogue } from "./dialogue";
import type { Report } from "./report";
import * as T from "three";
import {
  cache,
  add,
  group,
  box,
  ball,
  elf,
  lights,
  prop,
  V,
  loader,
} from "./models";
import { canvas, el, toast, sound, award } from "./ui";
import type Rapier from "@dimforge/rapier3d-compat";
export const city = new T.Scene(),
  player = elf(city),
  pos = player.obj.position;
city.background = new T.Color("#304d79");
city.fog = new T.FogExp2("#6286ad", 0.006);
const sun = lights(city);
sun.color.set("#ffdab4");
export const workshopSite = { x: -20, z: 182 };
export const places: Record<string, number[]> = {
  Workshop: [workshopSite.x, workshopSite.z - 9],
  Depot: [-10, 149],
  Park: [-86, -51],
  Highway: [0, -310],
};
export let ready = false;
let world: Rapier.World,
  R: typeof Rapier,
  ctrl: Rapier.KinematicCharacterController,
  collider: Rapier.Collider;
const blocks: T.Box3[] = [];
function obstacle(b: T.Box3) {
  const h = b.getSize(new V()).multiplyScalar(0.5),
    v = b.getCenter(new V());
  if (h.x * h.y * h.z > 0) {
    world.createCollider(
      R.ColliderDesc.cuboid(h.x, h.y, h.z)
        .setTranslation(v.x, v.y, v.z)
        .setCollisionGroups(0x0004ffff),
    );
    blocks.push(b);
  }
}
function floor(x: number, z: number) {
  if (!world) return 0.08;
  const hit = world.castRay(
    new R.Ray({ x, y: 80, z }, { x: 0, y: -1, z: 0 }),
    150,
    true,
    undefined,
    0xffff0001,
    collider,
  );
  return hit ? 80 - hit.timeOfImpact + 0.04 : 0.08;
}
const snow = new Float32Array(9000);
for (let i = 0; i < snow.length; i++) snow[i] = Math.random() * 60 - 30;
const flakes = new T.BufferGeometry();
flakes.setAttribute("position", new T.BufferAttribute(snow, 3));
const storm = add(
  city,
  new T.Points(
    flakes,
    new T.PointsMaterial({
      color: 0xffffff,
      size: 0.11,
      transparent: true,
      opacity: 0.86,
    }),
  ),
);
const sky = add(
  city,
  new T.Mesh(
    new T.SphereGeometry(630, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { time: { value: 0 } },
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;uniform float time;void main(){vec3 n=normalize(v);float a=atan(n.x,n.z);float y=n.y;float f=y-.4-.11*sin(a*5.+time*.3)-.05*sin(a*11.-time*.2);vec3 c=mix(vec3(.13,.26,.44),vec3(.003,.012,.07),smoothstep(0.,.48,y));c+=vec3(.02,.61,.36)*exp(-abs(f)*13.)*(.7+.22*sin(a*65.+time));c+=vec3(.22,.055,.39)*exp(-abs(f-.13-.04*sin(a*8.+time*.4))*21.);c+=step(.998,fract(sin(dot(floor(n.xy*490.),vec2(14.3,89.7)))*4123.))*smoothstep(.16,.45,y);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
    }),
  ),
);
const train = group(city, 0, 0, 155),
  crates: T.Group[] = [],
  labels: T.CanvasTexture[] = [];
prop(train, "train_locomotive", 0, 0.1, 0, 3.89, Math.PI / 2);
for (let i = 0; i < 3; i++) {
  let x = -6.1 * (i + 1);
  const wagon = group(train, x, 0.1, 0);
  wagon.scale.x = 1.55;
  prop(wagon, "train_tender_empty", 0, 0, 0, 2.86, Math.PI / 2);
  const crate = group(train, x, 2.42, 0);
  crates.push(crate);
  box(crate, "#b55a24", 0, 0, 0, 4.2, 2.6, 2.46);
  for (let j of [-1, 1]) {
    box(crate, "#f1a749", 1.88 * j, 0, 0, 0.25, 2.74, 2.54);
    box(crate, "#ffc967", 0, j * 1.18, 0, 4.31, 0.2, 2.58);
  }
  let c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  let tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  labels.push(tex);
  add(
    crate,
    new T.Mesh(
      new T.PlaneGeometry(3.3, 1.65),
      new T.MeshBasicMaterial({ map: tex }),
    ),
    0,
    0,
    1.3,
  );
}
export function manifest(ids: string[]) {
  labels.forEach((tex, i) => {
    let g = (tex.image as HTMLCanvasElement).getContext("2d")!;
    g.fillStyle = "#093637";
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#ffe8ad";
    g.font = "bold 145px monospace";
    g.textAlign = "center";
    g.fillText(ids[i], 256, 178, 500);
    tex.needsUpdate = true;
  });
}
manifest(["N", "P", "X"]);
const steam = Array.from({ length: 12 }, () =>
  ball(train, "#f6fbff", 0, 0, 0, 0.5),
);
const fx = effects(city),
  burst = fx.burst;
const snowGround = new Set<number>();
let decorations: ReturnType<typeof decorate> | undefined;
let whistle = false,
  previousSequence = -1;
export function weather(
  t: number,
  dt: number,
  cam: T.Camera,
  sequence: number,
  low: boolean,
  both = false,
) {
  decorations?.(t, cam, low);
  sky.position.copy(cam.position);
  sky.material.uniforms.time.value = t;
  storm.position.copy(cam.position);
  flakes.setDrawRange(0, low ? 800 : 3000);
  for (let i = 1; i < snow.length; i += 3)
    snow[i] = snow[i] < -30 ? 30 : snow[i] - dt * (2 + (i % 5));
  flakes.attributes.position.needsUpdate = true;
  const depart = Math.max(0, sequence - 3.2);
  train.position.x =
    sequence >= 0 ? 9 + depart * depart * 2.5 : ((t * 8 + 190) % 400) - 200;
  if (depart > 0 && !whistle) sound("whistle");
  whistle = depart > 0;
  crates.forEach(
    (o, i) =>
      (o.position.y =
        3.68 +
        (sequence >= 0 ? Math.max(0, 1 + i * 0.86 - sequence) ** 2 * 14 : 0)),
  );
  steam.forEach((o, i) => {
    let a = (t + i / 8) % 1.5;
    o.position.set(1.6 - a * 4, 3.9 + a * 2.6, Math.sin(i) * 0.33);
    o.scale.setScalar(0.28 + a * 0.34);
  });
  if (
    depart > 0 &&
    Math.floor(sequence * 3) !== Math.floor(previousSequence * 3)
  )
    burst(
      new V(
        train.position.x - 10 + Math.random() * 24,
        10 + Math.random() * 7,
        150,
      ),
      ["!#ff5062", "!#ffd558", "!#64ffbc"][Math.floor(sequence * 3) % 3],
      17,
    );
  if (
    both &&
    sequence > 4.6 &&
    Math.floor(sequence * 5) !== Math.floor(previousSequence * 5)
  ) {
    const index = Math.floor(sequence * 5);
    burst(
      new V(
        train.position.x - 7 + ((index % 5) - 2) * 5,
        8 + (index % 3) * 1.4,
        151,
      ),
      ["!#ffd469", "!#65fff3", "!#ff67ba"][index % 3],
      12,
    );
  }
  previousSequence = sequence;
  fx.tick(dt, low);
}
export async function load() {
  const [a, lib] = await Promise.all([
    loader.loadAsync("./city.glb"),
    import("@dimforge/rapier3d-compat"),
  ]);
  R = lib.default;
  await R.init();
  world = new R.World({ x: 0, y: -14, z: 0 });
  const batches = new Map<string, T.Mesh[]>();
  a.scene.updateMatrixWorld(true);
  for (const node of a.scene.children) {
    if (
      /Pine_Tree/.test(node.name) &&
      Math.hypot(node.position.x + 86, node.position.z + 57) < 11
    )
      continue;
    // The original sedan sits on the new crossing. Move it down its lane
    // before both the collision box and the render instance are built.
    if (node.name.endsWith("_CityCar_1")) {
      node.position.z = 182;
      node.updateMatrixWorld(true);
    }
    if (/SouthPortal/.test(node.name)) {
      node.position.z = 214;
      node.updateMatrixWorld(true);
    }
    if (/Streetlight/.test(node.name) && node.position.z === 222) {
      node.position.z = 200;
      node.updateMatrixWorld(true);
    }
    if (/Snowfall/.test(node.name)) continue;
    const terrain = /Landscape|Highway_Surface|Grid_And_Ramps/.test(node.name);
    const large = terrain || /Highway_Details/.test(node.name);
    if (/_CityB_|_OutB_|_CityCar_|_Gas_Station_/i.test(node.name))
      obstacle(new T.Box3().setFromObject(node));
    node.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const m = o.material as T.MeshStandardMaterial;
      if (/Window_Warm|Glow|Neon|Headlight/.test(m.name)) {
        m.emissive.copy(m.color);
        if (/Window_Warm/.test(m.name)) m.emissive.set("#ffb762");
        m.emissiveIntensity = 1.4;
      }
      if (terrain) {
        const g = o.geometry.clone().applyMatrix4(o.matrixWorld),
          p = g.attributes.position;
        const ids = g.index
          ? new Uint32Array(g.index.array)
          : Uint32Array.from({ length: p.count }, (_, i) => i);
        const surface = world.createCollider(
          R.ColliderDesc.trimesh(
            new Float32Array(p.array),
            ids,
          ).setCollisionGroups(0x0001ffff),
        );
        if (/Landscape/.test(node.name) || /Snow_Fresh/.test(m.name))
          snowGround.add(surface.handle);
      }
      if (!large) {
        const key =
          o.geometry.uuid +
          m.uuid +
          ":" +
          Math.floor(node.position.x / 160) +
          ":" +
          Math.floor(node.position.z / 160);
        const list = batches.get(key) ?? [];
        list.push(o);
        batches.set(key, list);
      }
    });
    if (large) city.add(node.clone());
  }
  for (let list of batches.values()) {
    const batch = new T.InstancedMesh(
      list[0].geometry,
      list[0].material,
      list.length,
    );
    list.forEach((o, i) => batch.setMatrixAt(i, o.matrixWorld));
    city.add(batch);
  }
  world.step();
  const cabin = group(
    city,
    workshopSite.x,
    floor(workshopSite.x, workshopSite.z),
    workshopSite.z,
  );
  box(cabin, "#8a3522", 0, 2, 0, 10, 4, 7);
  box(cabin, "#fff5e7", 0, 4.1, 0, 11, 0.45, 8);
  box(cabin, "#4f2f25", 0, 1.45, -3.52, 2, 2.9, 0.15);
  for (let s of [-1, 1]) {
    box(cabin, "!#ffc56d", 3 * s, 2, -3.52, 2.1, 1.8, 0.12);
    prop(cabin, "candycane_small", 1.45 * s, 0, -3.9, 2.6);
  }
  obstacle(new T.Box3().setFromObject(cabin));
  for (const node of a.scene.children)
    if (
      /Pine_Tree/.test(node.name) &&
      Math.hypot(node.position.x + 86, node.position.z + 57) >= 11
    ) {
      const v = node.position;
      obstacle(
        new T.Box3(
          new V(v.x - 0.65, v.y, v.z - 0.65),
          new V(v.x + 0.65, v.y + 5, v.z + 0.65),
        ),
      );
    }
  const park = group(city, -86, floor(-86, -60), -60);
  prop(park, "christmas_tree_decorated", 0, 0, 0, 19);
  obstacle(
    new T.Box3(
      new V(-87, park.position.y, -61),
      new V(-85, park.position.y + 12, -59),
    ),
  );
  for (let i = 0; i < 12; i++) {
    const x = Math.sin(i * 1.9) * 6,
      z = Math.cos(i * 1.9) * 6;
    prop(park, i % 2 ? "present_A_red" : "present_B_green", x, 0, z, 1.5, i);
  }
  for (const [name, [x, originZ]] of Object.entries(places)) {
    const z = name === "Highway" ? originZ - 25 : originZ;
    for (let s of [-1, 1]) {
      prop(city, "snowman_A", x + s * 5, floor(x + s * 5, z), z, 2.1);
      prop(city, "snowball_pile", x + s * 4, floor(x + s * 4, z), z, 0.66);
    }
    for (let i = -10; i <= 10; i++)
      ball(
        city,
        ["!#ff5f42", "!#ffe580", "!#67ffff"][(i + 12) % 3],
        x + i * 0.6,
        floor(x, z) + 4 + i * i * 0.017,
        z + 2,
        0.113,
      );
    for (let s of [-1, 1])
      box(
        city,
        "#523d39",
        x + s * 6,
        floor(x, z) + 2.85,
        z + 2,
        0.14,
        5.7,
        0.14,
      );
  }
  decorations = decorate(city, a.scene.children, cabin, park);
  train.position.y = floor(0, 155) + 0.14;
  const track = prop(
    city,
    "tracks_straight",
    0,
    train.position.y - 0.18,
    155,
    1,
    Math.PI / 2,
  );
  await Promise.resolve();
  cache.get("tracks_straight")!.then(() => {
    if (!track.children.length) return;
    let size = new T.Box3().setFromObject(track).getSize(new V());
    track.scale.multiplyScalar(6 / size.x);
    for (let i = -34; i <= 34; i++)
      if (i) {
        let o = track.clone();
        o.position.x = i * 6;
        city.add(o);
      }
  });
  box(city, "#74381f", -19, 1.9, 145, 9, 3.8, 6);
  box(city, "#fff8db", -19, 4, 145, 10, 0.5, 7);
  obstacle(new T.Box3(new V(-23.5, 0, 142), new V(-14.5, 4, 148)));
  ctrl = world.createCharacterController(0.025);
  ctrl.enableAutostep(0.38, 0.17, true);
  ctrl.enableSnapToGround(0.4);
  collider = world.createCollider(
    R.ColliderDesc.capsule(0.51, 0.32).setCollisionGroups(0x0002ffff),
  );
  world.step();
  ready = true;
  travel("Workshop");
}
const npcs = Array.from({ length: 14 }, (_, i) => {
  const actor = elf(
    city,
    ["#df283d", "#147968", "#1976a4", "#ae418e", "#533f98"][i % 5],
    ["#ffbc8a", "#bb6946", "#f59663"][i % 3],
  );
  if (i >= 12) {
    box(actor.obj, "#172943", 0, 1.6, 0, 0.99, 0.155, 0.91, 0.07);
    box(actor.obj, "!#ffbe30", 0, 1.61, 0.46, 0.16, 0.17, 0.06);
  }
  const gift = prop(actor.body, "present_A_red", 0, -0.085, 0.5, 0.43);
  gift.visible = false;
  return {
    actor,
    gift,
    courier: i % 3 === 1 && i < 12,
    p: actor.obj.position,
    cd: 0,
    angry: false,
    wounded: false,
    stun: 0,
    down: 0,
    peaceful: false,
    phase: i * 4.1,
  };
});
const shots: { o: T.Group; v: T.Vector3; enemy: boolean; life: number }[] = [];
const giftLimit = 10;
let droppedCount = 0,
  santaDelay = 0;
const parcels: {
  box: T.Group;
  ground: number;
  speed: number;
  age: number;
  scale: number;
}[] = [];
function dropGift(gift: T.Group) {
  // The model's origin is at the bottom of the package.
  gift.updateWorldMatrix(true, false);
  const box = gift.clone();
  gift.matrixWorld.decompose(box.position, box.quaternion, box.scale);
  box.rotation.set(
    0,
    Math.atan2(gift.matrixWorld.elements[8], gift.matrixWorld.elements[10]),
    0,
  );
  city.add(box);
  gift.visible = false;
  parcels.push({
    box,
    ground: floor(box.position.x, box.position.z),
    speed: 0,
    age: 0,
    scale: box.scale.x,
  });
  droppedCount++;
  if (droppedCount === giftLimit) santaDelay = 1.2;
}
function updateParcels(dt: number) {
  for (let i = parcels.length - 1; i >= 0; i--) {
    const p = parcels[i];
    p.age += dt;
    p.speed -= dt * 12;
    p.box.position.y += dt * p.speed;
    if (p.box.position.y <= p.ground) {
      p.box.position.y = p.ground;
      p.speed = p.speed < -1 ? -p.speed * 0.26 : 0;
    }
    if (p.age >= 6) {
      city.remove(p.box);
      parcels.splice(i, 1);
    } else if (p.age > 5.5) p.box.scale.setScalar(p.scale * (6 - p.age) * 2);
  }
}
const maxHearts = 3,
  maxFreezes = 3;
let yaw = 0,
  pitch = 0.14,
  vy = 0,
  grounded = true,
  freeze = 0,
  cooldown = 0,
  nextVolley = 0,
  hits = 0,
  score = 0,
  streak = 0,
  health = maxHearts,
  freezes = 0,
  protection = 0,
  elapsed = 0,
  walking = 0;
let parkVisit = false,
  depotVisit = false;
const frozen = prop(city, "snowman_A", 0, 0, 0, 2.1);
frozen.visible = false;
export const keys = new Set<string>();
export function turn(x: number, y: number) {
  yaw -= x * 0.003;
  pitch = T.MathUtils.clamp(pitch + y * 0.002, -0.65, 1.1);
}
function place(i: number, returning = false) {
  const n = npcs[i],
    a = i * 2.4,
    d = returning ? 25 : 7 + i * 0.85;
  n.p.set(
    pos.x + (i || returning ? Math.sin(a) * d : 0.85),
    0,
    pos.z - Math.cos(a) * d,
  );
  n.p.y = floor(n.p.x, n.p.z);
  for (
    let retry = 0;
    retry < 8 &&
    blocks.some((b) => b.containsPoint(n.p.clone().add(new V(0, 1, 0))));
    retry++
  ) {
    n.p.set(
      pos.x + Math.sin(a + retry + 1) * d,
      0,
      pos.z - Math.cos(a + retry + 1) * d,
    );
    n.p.y = floor(n.p.x, n.p.z);
  }
  n.cd = 1 + i * 0.12;
  n.angry = false;
  n.gift.visible = n.courier;
  n.wounded = false;
  n.peaceful = returning;
  n.stun = n.down = 0;
  n.actor.obj.rotation.z = 0;
  n.actor.obj.scale.setScalar(1);
}

const speech = dialogue(npcs, pos, (from, to) => {
  const delta = to.clone().sub(from),
    d = delta.length();
  return ray(from, delta.normalize(), d) >= d - 0.12;
});
let totals = { throws: 0, hits: 0, knockouts: 0, peak: 0, seconds: 0 };
function report(reason: Report["reason"]): Report {
  return { ...totals, reason, score, gifts: droppedCount, freezes };
}
export function startRound() {
  totals = { throws: 0, hits: 0, knockouts: 0, peak: 0, seconds: 0 };
  droppedCount = santaDelay = 0;
  score = freezes = freeze = protection = 0;
  health = maxHearts;
  frozen.visible = false;
  player.obj.visible = true;
  travel("Workshop");
}
export function travel(name: string) {
  speech.reset();
  fx.clear();
  const [x, z] = places[name];
  pos.set(x, floor(x, z), z);
  vy = yaw = hits = streak = nextVolley = cooldown = 0;
  pitch = 0.14;

  collider.setTranslation({ x, y: pos.y + 0.84, z });
  npcs.forEach((_, i) => place(i));
  for (let s of shots) city.remove(s.o);
  shots.length = 0;
  for (const p of parcels) city.remove(p.box);
  parcels.length = 0;
}
const dir = new V(),
  up = new V(0, 1, 0);
function ray(origin: T.Vector3, direction: T.Vector3, max: number) {
  return (
    world.castRay(
      new R.Ray(origin, direction),
      max,
      true,
      undefined,
      undefined,
      collider,
    )?.timeOfImpact ?? max
  );
}
function shoot(start: T.Vector3, velocity: T.Vector3, enemy: boolean) {
  const o = prop(city, "snowball", start.x, start.y, start.z, 0.29);
  shots.push({ o, v: velocity, enemy, life: 3 });
  sound("step");
}
export function fire(cam: T.Camera) {
  if (cooldown > 0 || freeze > 0 || santaDelay > 0) return;
  const origin = pos.clone().add(new V(0, 1.29, 0)),
    aim = cam.getWorldDirection(new V());
  let distance = 30;
  for (const n of npcs)
    if (n.actor.obj.visible && !n.down) {
      const delta = n.p.clone().add(up).sub(cam.position),
        d = delta.dot(aim);
      if (d > 0 && delta.addScaledVector(aim, -d).length() < 1.15)
        distance = Math.min(distance, d);
    }
  const v = cam.position.clone().addScaledVector(aim, distance).sub(origin);
  let d = v.length();
  v.normalize().multiplyScalar(29);
  v.y += (d * 4.9) / 29;
  shoot(origin, v, false);
  totals.throws++;
  player.shoot();
  cooldown = 0.29;
}
export function interact() {
  if (pos.distanceTo(new V(workshopSite.x, 0, workshopSite.z - 3.6)) < 3)
    return true;
  speech.request();
  return false;
}
export function play(t: number, dt: number, cam: T.PerspectiveCamera) {
  totals.seconds += dt;
  updateParcels(dt);
  if (santaDelay > 0) {
    santaDelay -= dt;
    if (santaDelay <= 0) return report("gifts");
    return;
  }
  elapsed += dt;
  if (elapsed >= 600 && !saveTime) {
    award(6);
    saveTime = true;
  }
  cooldown -= dt;
  nextVolley -= dt;
  protection = Math.max(0, protection - dt);
  if (freeze > 0) {
    freeze = Math.max(0, freeze - dt);
    if (freeze === 0) {
      if (freezes === maxFreezes) return report("frozen");
      health = maxHearts;
      protection = 2;
      nextVolley = 2;
      burst(pos.clone().add(up));
      toast(
        freezes === 2
          ? "Last life! One more freeze brings Santa."
          : "Thawed! Two seconds of protection.",
      );
    }
  }
  frozen.visible = freeze > 0;
  frozen.position.copy(pos);
  player.obj.visible = !frozen.visible;
  const key = (k: string) => Number(keys.has(k));
  dir
    .set(key("KeyD") - key("KeyA"), 0, key("KeyS") - key("KeyW"))
    .applyAxisAngle(up, yaw)
    .normalize();
  if (frozen.visible) dir.setScalar(0);
  let speed = key("ShiftLeft") || key("ShiftRight") ? 11 : 5.6;
  if (grounded && keys.has("Space") && !frozen.visible) vy = 7;
  vy -= 18 * dt;
  const delta = dir.clone().multiplyScalar(dt * speed);
  delta.y = vy * dt;
  ctrl.computeColliderMovement(collider, delta);
  const movement = ctrl.computedMovement();
  pos.add(new V(movement.x, movement.y, movement.z));
  grounded = ctrl.computedGrounded();
  if (grounded) vy = 0;
  if (pos.y < -6 || Math.abs(pos.x) > 485 || Math.abs(pos.z) > 415)
    travel("Workshop");
  collider.setTranslation({ x: pos.x, y: pos.y + 0.84, z: pos.z });
  world.step();
  if (dir.length() && grounded && (walking -= dt) < 0) {
    walking = 2.5 / speed;
    sound("step");
    const ground = world.castRay(
      new R.Ray({ x: pos.x, y: pos.y + 0.4, z: pos.z }, { x: 0, y: -1, z: 0 }),
      0.65,
      true,
      undefined,
      0xffff0001,
      collider,
    );
    if (ground && snowGround.has(ground.collider.handle))
      fx.step(pos, dir, pos.y + 0.4 - ground.timeOfImpact);
  }
  fx.breath(player.obj, 0, t, dt, cam);
  player.obj.rotation.y = yaw + Math.PI;
  player.pose(t, dt, dir.length(), 0, 0, +!grounded);
  const target = pos.clone().add(new V(0.78, 1.55, 0).applyAxisAngle(up, yaw));
  const back = new V(0, Math.sin(pitch), Math.cos(pitch)).applyAxisAngle(
    up,
    yaw,
  );
  cam.position
    .copy(target)
    .addScaledVector(back, Math.max(0.18, ray(target, back, 5.8) - 0.15));
  cam.lookAt(target);
  const level = Math.min(5, Math.ceil(hits / 2));
  npcs.forEach((n, i) => {
    const active = i < 6 + level + (level === 5 ? 3 : 0);
    n.actor.obj.visible = active;
    if (!active) return;
    if (n.down > 0) {
      n.down = Math.max(0, n.down - dt);
      const age = 20 - n.down;
      const fall = Math.min(1, age / 0.42);
      n.actor.obj.rotation.z = fall * 1.55;
      n.p.y = floor(n.p.x, n.p.z) + fall * 0.4;
      n.actor.obj.scale.setScalar(T.MathUtils.clamp((1.8 - age) / 0.55, 0, 1));
      n.actor.obj.visible = age < 1.8;
      if (!n.down) place(i, true);
      return;
    }
    if (n.stun > 0) {
      n.stun = Math.max(0, n.stun - dt);
      n.actor.pose(t, dt);
      n.actor.obj.rotation.z =
        0.16 * Math.sin(t * 16) * Math.min(1, n.stun * 4);
      return;
    }
    if (n.p.distanceTo(pos) > 38) place(i, n.peaceful);
    const v = pos.clone().sub(n.p),
      d = v.length();
    v.y = 0;
    v.normalize();
    n.angry ||= !n.gift.visible && !n.peaceful && level > 0 && i < level * 3;

    n.actor.obj.rotation.y = Math.atan2(v.x, v.z);

    let step = n.angry ? (d > 8 ? 3.7 : 0) : 0.55 * Math.sin(t + n.phase);
    const move = v
      .clone()
      .multiplyScalar(step)
      .addScaledVector(
        new V(v.z, 0, -v.x),
        Math.sin(t * 2 + n.phase) * (n.angry ? 1.8 : i ? 0.43 : 0.08),
      );
    if (ray(n.p.clone().add(up), move.clone().normalize(), 0.8) > 0.7)
      n.p.addScaledVector(move, dt);
    n.p.y = floor(n.p.x, n.p.z);
    if (
      n.angry &&
      d < 20 &&
      (n.cd -= dt) < 0 &&
      freeze <= 0 &&
      nextVolley <= 0
    ) {
      nextVolley = 1.35 - level * 0.1;
      n.cd = 2.8 + Math.random() * 2;
      const time = Math.max(0.38, d / 13);
      const velocity = pos
        .clone()
        .sub(n.p)
        .multiplyScalar(1 / time);
      velocity.y += time * 4.9 - 0.28 / time;
      velocity.x += Math.random() * 1.65 - 0.825;
      shoot(n.p.clone().addScaledVector(up, 1.25), velocity, true);
      n.actor.shoot();
    }
    fx.breath(n.actor.obj, i + 1, t, dt, cam);
    n.actor.pose(t, dt, Math.min(1, move.length()), 0, 0, 0, n.gift.visible);
  });
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i],
      p = s.o.position;
    s.v.y -= 9.8 * dt;
    const len = s.v.length() * dt,
      dist = ray(p, s.v.clone().normalize(), len);
    p.addScaledVector(s.v, dist / s.v.length());
    let stop = dist < len || (s.life -= dt) < 0;
    if (s.enemy) {
      if (p.distanceTo(pos.clone().add(up)) < 0.9) {
        stop = true;
        if (!freeze && !protection) {
          player.hurt();
          streak = 0;
          if (--health <= 0) {
            freezes++;
            freeze = 3;
            toast(
              freezes === maxFreezes
                ? "Frozen three times! Santa is coming…"
                : "Frozen! " + (maxFreezes - freezes) + " lives left",
            );
          }
        }
      }
    } else
      for (const n of npcs)
        if (
          !n.down &&
          n.actor.obj.visible &&
          p.distanceTo(n.p.clone().add(up)) < 1.05
        ) {
          n.actor.hurt();
          n.angry = true;
          const carried = n.gift.visible;
          if (carried) dropGift(n.gift);
          if (n.wounded) {
            totals.knockouts++;
            n.down = 20;
            n.angry = false;
            burst(n.p.clone().add(up), "!#ffdb62", 7);
          } else {
            n.wounded = true;
            n.stun = 1.4;
            n.cd = Math.max(0.75, n.cd);
          }
          stop = true;
          hits++;
          totals.hits++;
          totals.peak = Math.max(totals.peak, Math.min(5, Math.ceil(hits / 2)));
          score += 100 * ++streak;
          award(hits === 1 ? 3 : hits === 9 ? 4 : -1, score);
          toast(
            (carried
              ? santaDelay > 0
                ? "Ten presents dropped! Santa is coming…"
                : droppedCount === 9
                  ? "One more present brings Santa!"
                  : "Present dropped!"
              : n.down
                ? "Knocked out!"
                : "Stunned • One more hit!") +
              "　+" +
              streak * 100 +
              (hits === 9 ? " • Enforcement deployed!" : ""),
          );
          break;
        }
    if (stop) {
      burst(p);
      city.remove(s.o);
      shots.splice(i, 1);
      sound("hit");
      if (santaDelay > 0) break;
    }
  }

  if (Math.hypot(pos.x + 86, pos.z + 51) < 14) parkVisit = true;
  if (Math.hypot(pos.x + 10, pos.z - 149) < 14) depotVisit = true;
  if (parkVisit && depotVisit) {
    award(5);
    parkVisit = false;
    depotVisit = false;
  }
  el("rank").textContent = [
    "Nice List",
    "★ Mildly Mischievous",
    "★★ Festive Nuisance",
    "★★★ Christmas Menace",
    "★★★★ Wanted by Santa",
    "★★★★★ Absolute Sleighhem",
  ][level];
  el("life").textContent =
    "♥".repeat(health) +
    "♡".repeat(maxHearts - health) +
    "　Freezes " +
    freezes +
    "/" +
    maxFreezes +
    (freeze > 0
      ? " · Frozen " + Math.ceil(freeze) + "s"
      : protection > 0
        ? " · Protected " + Math.ceil(protection) + "s"
        : freezes === 2
          ? " · Last life"
          : "");
  el("drops").textContent =
    "Presents dropped " + droppedCount + "/" + giftLimit;
  el("score").textContent = score + " pts　×" + streak;
  el("time").textContent =
    "Avoiding code • " +
    Math.floor(totals.seconds / 60) +
    ":" +
    String(Math.floor(totals.seconds % 60)).padStart(2, "0");
  speech.tick(cam, dt, freezes === 2 || droppedCount >= 8);
  drawMap(false);
}
let saveTime = false;
export function drawMap(full: boolean) {
  const map = canvas(full ? "map" : "mini"),
    g = map.getContext("2d")!,
    w = map.width,
    h = map.height,
    s = full ? 0.29 : 1.38;
  g.fillStyle = "#123d49";
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(w / 2, h / 2);
  g.scale(s, s);
  if (!full) g.translate(-pos.x, -pos.z);
  g.strokeStyle = "#7196a6";
  g.lineWidth = 10;
  g.beginPath();
  g.roundRect(-350, -310, 700, 570, 140);
  g.stroke();
  g.fillStyle = "#41616a";
  for (let b of blocks)
    g.fillRect(b.min.x, b.min.z, b.max.x - b.min.x, b.max.z - b.min.z);
  g.fillStyle = "#e5c191";
  g.fillRect(-200, 154, 400, 2);
  for (let [label, [x, z]] of Object.entries(places)) {
    g.fillStyle = "#ffcd61";
    g.beginPath();
    g.arc(x, z, 4 / s, 0, 7);
    g.fill();
    g.font = 12 / s + "px monospace";
    g.fillText(label, x + 7 / s, z + (label === "Workshop" ? 11 : -4) / s);
  }
  if (!full)
    for (let n of npcs)
      if (n.actor.obj.visible && !n.down) {
        g.fillStyle = n.wounded ? "#ffbe38" : n.angry ? "#ff5454" : "#4dffac";
        g.fillRect(n.p.x - 1, n.p.z - 1, 3, 3);
      }
  g.translate(pos.x, pos.z);
  g.rotate(-yaw);
  g.fillStyle = "white";
  g.beginPath();
  g.moveTo(0, -8 / s);
  g.lineTo(-5 / s, 6 / s);
  g.lineTo(5 / s, 6 / s);
  g.fill();
  g.restore();
}
