import * as T from "three";
import { add, ball, box, elf, group, lights, prop } from "./models";
import { sound } from "./ui";

export function createFinale() {
  const scene = new T.Scene();
  scene.background = new T.Color("#183960");
  scene.fog = new T.Fog("#284a70", 9, 25);
  lights(scene);
  box(scene, "#daeaff", 0, -0.16, 0, 60, 0.3, 55);
  for (let i = -5; i <= 5; i++)
    prop(
      scene,
      "christmas_tree_decorated",
      i * 3,
      0,
      -5 - Math.abs(i % 3),
      4 + Math.cos(i) * 1.6,
      i,
    );
  for (let i = 0; i < 95; i++)
    ball(
      scene,
      "!#ffedbc",
      Math.random() * 24 - 12,
      Math.random() * 10,
      -9,
      0.024,
    );
  const red = "#c62239",
    fur = "#fff7df",
    boots = "#321d27",
    gold = "#ffbd32",
    skin = "#ffb883";
  const santa = group(scene, -1.45, 0, 0),
    head = group(santa, 0, 2.58, 0);
  ball(santa, red, 0, 1.35, 0, 0.92, 1, 0.77);
  ball(santa, fur, 0, 0.72, 0, 0.79, 0.17, 0.64);
  ball(santa, boots, 0, 1.24, 0, 0.95, 0.17, 0.8);
  box(santa, gold, 0, 1.25, 0.8, 0.47, 0.31, 0.09, 0.04);
  box(santa, boots, 0, 1.25, 0.85, 0.29, 0.16, 0.04);
  ball(head, skin, 0, 0, 0, 0.63, 0.6, 0.57);
  ball(head, fur, 0, -0.36, 0.27, 0.65, 0.52, 0.44);
  const arms: T.Group[] = [];
  for (const sign of [-1, 1]) {
    ball(santa, boots, sign * 0.36, 0.35, 0, 0.25, 0.36, 0.26);
    ball(santa, boots, sign * 0.36, 0.19, 0.16, 0.3, 0.2, 0.42);
    const arm = group(santa, sign * 0.72, 1.85, 0);
    arms.push(arm);
    ball(arm, red, 0, -0.34, 0, 0.26, 0.52, 0.26);
    ball(arm, fur, 0, -0.74, 0, 0.255, 0.13, 0.25);
    ball(arm, boots, 0, -0.94, 0, 0.225, 0.24, 0.22);
    ball(head, fur, sign * 0.56, -0.05, 0, 0.15, 0.35, 0.24);
    ball(head, boots, sign * 0.215, 0.06, 0.535, 0.052, 0.079, 0.038);
    ball(head, fur, sign * 0.21, 0.19, 0.52, 0.155, 0.05, 0.055).rotation.z =
      sign * 0.23;
    add(
      head,
      new T.Mesh(
        new T.TorusGeometry(0.155, 0.017, 6, 24),
        new T.MeshStandardMaterial({ color: gold }),
      ),
      sign * 0.18,
      0.025,
      0.586,
    );
    ball(head, fur, sign * 0.18, -0.19, 0.67, 0.24, 0.112, 0.115).rotation.z =
      -sign * 0.25;
    for (let i = 0; i < 4; i++)
      ball(
        head,
        fur,
        sign * (0.48 - i * 0.134),
        -0.27 - i * 0.135,
        0.44,
        0.2,
        0.245,
        0.19,
      );
  }
  ball(head, "#f68969", 0, -0.06, 0.626, 0.14, 0.12, 0.13);
  ball(head, red, 0, 0.48, 0, 0.65, 0.48, 0.63);
  ball(head, red, -0.46, 0.76, 0, 0.48, 0.22, 0.23).rotation.z = 0.26;
  ball(head, fur, -0.91, 0.6, 0, 0.19);
  ball(head, fur, 0, 0.345, 0, 0.71, 0.15, 0.69);
  const hero = elf(scene);
  hero.obj.position.x = 1.2;
  hero.obj.rotation.y = -0.48;
  const parcel = group(scene, 1.2, 0, 0);
  box(parcel, "#107963", 0, 1.14, 0, 2.24, 2.28, 2.24, 0.08);
  box(parcel, "#1b9b7c", 0, 2.12, 0, 2.36, 0.38, 2.36, 0.06);
  for (const s of [-1, 1]) {
    box(parcel, gold, 0, 1.16, s * 1.19, 0.38, 2.32, 0.035);
    box(parcel, gold, s * 1.19, 1.16, 0, 0.035, 2.32, 0.38);
    ball(parcel, gold, s * 0.33, 2.51, 0, 0.45, 0.17, 0.18).rotation.z =
      s * 0.4;
  }
  box(parcel, gold, 0, 2.32, 0, 2.4, 0.05, 0.38);
  box(parcel, gold, 0, 2.32, 0, 0.38, 0.05, 2.4);
  const flakes = Array.from({ length: 64 }, () =>
    ball(scene, "!#fff9db", 0, 0, 0, 0.055),
  );
  const halo = add(scene, new T.PointLight(0xffde89, 0, 9), -1.45, 3, 2);
  let landed = false;
  function draw(
    renderer: T.WebGLRenderer,
    camera: T.PerspectiveCamera,
    t: number,
    dt: number,
  ) {
    const reveal = T.MathUtils.smoothstep(t, 2.55, 3.45);
    halo.intensity = 28 * Math.exp(-((t - 0.68) ** 2) / 0.13);
    const drop = Math.max(0, t - 1.5),
      impact = drop - 0.75;
    if (impact >= 0 && !landed) sound("hit");
    landed = impact >= 0;
    santa.position.y = 7 * Math.max(0, 1 - (t / 0.72) ** 2);
    santa.rotation.y = 0.38;
    head.rotation.x = 0.09 * Math.sin(t * 5);
    arms[0].rotation.z = -0.23;
    arms[1].rotation.z =
      0.23 +
      2.1 * T.MathUtils.smoothstep(t, 0.72, 1.4) -
      1.75 * T.MathUtils.smoothstep(t, 1.65, 2.2);
    parcel.position.y = Math.max(0, 9 - 16 * drop * drop);
    parcel.rotation.z = landed
      ? 0.11 * Math.sin(impact * 15) * Math.exp(-impact * 2)
      : 0;
    hero.obj.visible = !landed;
    hero.pose(t, dt, 0, 0, 0, t > 1.3 ? 1 : 0);
    flakes.forEach((o, i) => {
      if (t < 1.46) {
        const radius = 0.35 + t * (1 + (i % 4)) * 0.84;
        o.visible = true;
        o.position.set(
          -1.45 + Math.sin(i) * radius,
          Math.max(0, 4.6 - t * (2 + (i % 5))),
          Math.cos(i) * radius,
        );
        return;
      }
      o.visible = landed && impact < 1.4;
      o.position.set(
        1.2 + Math.cos(i) * impact * 3,
        Math.max(0, impact * (4 + (i % 6)) - 6 * impact * impact),
        Math.sin(i) * impact * 3,
      );
    });
    camera.fov = 46 + 12 * (1 - T.MathUtils.smoothstep(t, 0, 1.4));
    camera.updateProjectionMatrix();
    camera.position.set(
      -1.6 * Math.max(0, 1 - t),
      2.85,
      Math.max(7.4, 7.1 / camera.aspect) + 1.2 * reveal,
    );
    camera.lookAt(reveal * camera.aspect * 1.57, 1.1, 0);
    renderer.render(scene, camera);
  }
  return draw;
}
