import * as T from "three";
import { V, box, group, add, prop } from "./models";

function sign(
  root: T.Object3D,
  text: string,
  sub: string,
  width: number,
  x: number,
  y: number,
  z: number,
  angle = 0,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = sub ? 240 : 176;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#083a36";
  g.fillRect(0, 0, 1536, canvas.height);
  g.lineWidth = 9;
  g.strokeStyle = "#e2ad46";
  g.strokeRect(8, 8, 1520, canvas.height - 16);
  g.textAlign = "center";
  g.fillStyle = "#fff5d5";
  g.font = "bold 113px Georgia";
  g.fillText(text, 768, 123, 1350);
  if (sub) {
    g.fillStyle = "#ffce73";
    g.font = "bold 64px Georgia";
    g.fillText(sub, 768, 203);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const panel = add(
    root,
    new T.Mesh(
      new T.PlaneGeometry(width, (width * canvas.height) / 1536),
      new T.MeshBasicMaterial({ map }),
    ),
    x,
    y,
    z,
  );
  panel.rotation.y = angle;
}
export function decorate(
  scene: T.Scene,
  nodes: T.Object3D[],
  cabin: T.Group,
  park: T.Group,
) {
  const red = "#f74145",
    gold = "#ffd260",
    mint = "#64ffc0",
    white = "#fffbdd";
  const palette = [red, gold, mint, white];
  const time = { value: 0 };
  const bulbs = new T.MeshBasicMaterial();
  bulbs.onBeforeCompile = (shader) => {
    shader.uniforms.clock = time;
    shader.vertexShader =
      "uniform float clock;\n" +
      shader.vertexShader.replace(
        "#include <color_vertex>",
        `#include <color_vertex>
 float phase=clock*2.+instanceMatrix[3].x*1.6+instanceMatrix[3].z*2.1+instanceMatrix[3].y;
 vColor.rgb=mix(vColor.rgb,vColor.gbr,.12+.12*sin(phase*.44))*(1.+.38*sin(phase));`,
      );
  };
  const shapes = {
    light: [new T.IcosahedronGeometry(1, 0), bulbs],
    cloth: [new T.BoxGeometry(), new T.MeshLambertMaterial()],
    ring: [new T.TorusGeometry(0.5, 0.14, 5, 16), new T.MeshLambertMaterial()],
  } as const;
  type Kind = keyof typeof shapes;
  const chunks = new Map<
    string,
    { kind: Kind; items: [T.Matrix4, string][] }
  >();
  const o = new T.Object3D();
  function piece(
    kind: Kind,
    x: number,
    y: number,
    z: number,
    color: string,
    w: number,
    h = w,
    d = w,
    angle = 0,
  ) {
    const key = kind + Math.floor(x / 100) + "," + Math.floor(z / 100);
    if (!chunks.has(key)) chunks.set(key, { kind, items: [] });
    o.position.set(x, y, z);
    o.rotation.set(0, angle, 0);
    o.scale.set(w, h, d);
    o.updateMatrix();
    chunks.get(key)!.items.push([o.matrix.clone(), color]);
  }
  const wire = new T.LineBasicMaterial({ color: 0x254439 });
  function strand(
    x: number,
    z: number,
    y: number,
    dx: number,
    dz: number,
    sag = 0,
    spacing = 0.48,
    size = 0.105,
  ) {
    const count = Math.ceil(Math.hypot(dx, dz) / spacing);
    if (sag > 0) {
      const points = Array.from({ length: 13 }, (_, i) => {
        const a = i / 12;
        return new V(x + dx * a, y - 4 * a * (1 - a) * sag + 0.05, z + dz * a);
      });
      add(
        scene,
        new T.Line(new T.BufferGeometry().setFromPoints(points), wire),
      );
    }
    for (let i = 0; i <= count; i++) {
      const a = i / count;
      piece(
        "light",
        x + dx * a,
        y - 4 * a * (1 - a) * sag,
        z + dz * a,
        palette[i % 4],
        size,
        size * 1.28,
        size,
      );
    }
  }
  function wreath(x: number, y: number, z: number, size: number, rot = 0) {
    piece("ring", x, y, z, "#147444", size, size, size, rot);
    piece(
      "cloth",
      x,
      y + 0.42 * size,
      z,
      red,
      0.54 * size,
      0.27 * size,
      0.35 * size,
      rot,
    );
    piece("light", x, y - 0.49 * size, z, gold, 0.14 * size);
  }
  const close: T.Group[] = [];
  const local = (x: number, y: number, z: number) => {
    const a = group(scene, x, y, z);
    close.push(a);
    return a;
  };
  const { x: cx, z: cz, y: cy } = cabin.position;
  const home = local(cx, cy, cz);
  sign(home, "NORTH POLE  •  WORKSHOP", "", 7, 0, 3.46, -3.67, Math.PI);
  prop(home, "wreath", 0, 2, -3.77, 1, Math.PI);
  box(home, "#79362a", 3, 4.78, 1, 0.95, 1.6, 0.95);
  box(home, "#fff6e9", 3, 5.62, 1, 1.18, 0.19, 1.18);
  for (const s of [-1, 1]) {
    strand(cx - 5.5, cz + s * 4.08, cy + 4, 11, 0, 0.12, 0.31);
    strand(cx + s * 5.54, cz - 4, cy + 4, 0, 8, 0.13, 0.32);
    box(home, "#5b2926", s * 3, 2, -3.61, 0.11, 1.8, 0.08);
    box(home, "#5b2926", s * 3, 2, -3.61, 2.1, 0.11, 0.08);
    prop(home, "lantern_decorated", s * 4.45, 1.46, -3.81, 0.92);
  }
  const haze = Array.from({ length: 8 }, () =>
    add(
      home,
      new T.Mesh(
        new T.IcosahedronGeometry(1, 1),
        new T.MeshBasicMaterial({
          transparent: true,
          depthWrite: false,
          color: 0xe2edff,
        }),
      ),
    ),
  );
  const station = local(-19, 0, 145);
  sign(station, "NORTHPORT  •  EXPRESS", "", 8.7, 0, 3.12, 3.11);
  strand(-24, 148.6, 3.95, 10, 0, 0.39, 0.29);
  for (let i = 0; i < 13; i++)
    piece(
      "cloth",
      -23.5 + i * 0.75,
      3.85 - 0.38 * Math.sin((i * Math.PI) / 12),
      148.48,
      "#135e38",
      0.79,
      0.24,
      0.18,
    );
  for (const s of [-1, 1]) {
    wreath(-19 + s * 3, 1.94, 148.22, 1.15);
    prop(station, "lantern_decorated", s * 4, 1, 3.18, 1.25);
    prop(station, "present_B_green", s * 2.7, 0, 3.77, 0.9);
    prop(station, "present_A_red", s * 3.65, 0, 3.74, 0.69);
  }
  for (const s of [-1, 1]) {
    const display = local(-86 + 9 * s, park.position.y, -63);
    prop(display, "christmas_tree_decorated", 0, 0, 0, 6.4);
    prop(display, "lantern_decorated", -0.9 * s, 0.12, 1.9, 1.15);
    prop(display, "present_A_red", 1.1 * s, 0, 2, 0.87);
  }
  const grove = local(park.position.x, park.position.y, park.position.z);
  for (let i = 0; i < 12; i++) {
    const a = i * 1.9,
      x = Math.sin(a) * 6,
      z = Math.cos(a) * 6;
    piece("light", x - 86, park.position.y + 1.53, z - 60, gold, 0.14);
    if (i % 2 === 0)
      prop(grove, "candycane_small", x * 0.79, 0, z * 0.79, 2.5, a);
  }
  for (let i = 0; i < 150; i++) {
    const a = i * 0.26,
      r = 6.6 - i * 0.038;
    piece(
      "light",
      -86 + r * Math.sin(a),
      park.position.y + 2 + i * 0.1,
      -60 + r * Math.cos(a),
      palette[i % 4],
      0.17,
    );
  }
  for (const node of nodes) {
    const { x, y, z } = node.position;
    if (/Welcome_Portal/.test(node.name)) {
      for (let s of [-1, 1]) {
        sign(
          scene,
          "WELCOME TO NORTHPORT",
          "Powered by Questionable Engineering",
          20,
          0,
          9.24,
          z + s * 1.28,
          s > 0 ? 0 : Math.PI,
        );
        strand(-14, z + s * 1.35, 10.74, 28, 0, 0, 0.52, 0.15);
        wreath(11.6, 9.23, z + s * 1.3, 1.66);
        wreath(-11.6, 9.23, z + s * 1.3, 1.66);
      }
    }
    if (/Streetlight/.test(node.name)) {
      const rot = Math.abs(node.quaternion.y) > 0.5 ? Math.PI / 2 : 0;
      wreath(x, 6.5, z, 1.32, rot);
      const dx = Math.cos(rot),
        dz = -Math.sin(rot);
      piece(
        "cloth",
        x + 0.72 * dx,
        4.6,
        z + 0.72 * dz,
        red,
        1.15,
        1.95,
        0.08,
        rot,
      );
      piece(
        "cloth",
        x + 0.72 * dx,
        4,
        z + 0.72 * dz,
        gold,
        1.16,
        0.14,
        0.11,
        rot,
      );
      piece("light", x + 0.72 * dx, 4.85, z + 0.72 * dz, gold, 0.27);
      if (Math.abs(x) < 1 && Math.abs(z - 155) > 12)
        strand(-10, z, 8.6, 20, 0, 1.52, 0.55, 0.14);
      else if (Math.abs(z - 26) < 1)
        strand(x, 16, 8.6, 0, 20, 1.52, 0.55, 0.14);
    }
    if (/_CityB_|_OutB_/.test(node.name)) {
      const b = new T.Box3().setFromObject(node),
        w = b.max.x - b.min.x,
        d = b.max.z - b.min.z;
      for (const side of [b.min.z, b.max.z])
        strand(b.min.x, side, b.max.y + 0.06, w, 0, 0, 0.95, 0.16);
      for (const side of [b.min.x, b.max.x])
        strand(side, b.min.z, b.max.y + 0.06, 0, d, 0, 0.95, 0.16);
      const front = x > 0 ? b.min.x - 0.08 : b.max.x + 0.08;
      wreath(front, 4.1, z, 1.5, Math.PI / 2);
      if (Math.abs(x) < 30 && b.max.y > 14) {
        for (let j = 0; j < 4; j++)
          for (let k = -j; k <= j; k++) {
            piece(
              "light",
              front,
              11 - j * 1.13,
              z + k * 0.8,
              j === 0 ? gold : k % 2 ? mint : red,
              0.22,
              0.37,
              0.24,
            );
          }
      }
      const face = z > 0 ? b.min.z - 0.1 : b.max.z + 0.1;
      wreath(x, 4.3, face, 1.54);
      // A lit fir silhouette in the upper windows.
      if (b.max.y > 15)
        for (let j = 0; j < 4; j++)
          for (let k = -j; k <= j; k++)
            piece(
              "light",
              x + k * 0.72,
              12 - j * 1.36,
              face,
              j === 0 ? gold : k % 2 ? mint : red,
              0.25,
              0.35,
              0.19,
            );
    }
    if (
      /Pine_Tree/.test(node.name) &&
      (Math.abs(x) > 230 ||
        Math.abs(z) > 215 ||
        Math.hypot(x + 86, z + 60) < 35)
    ) {
      if (Math.hypot(x + 86, z + 57) < 11) continue;
      const scale = node.scale.y;
      for (let i = 0; i < 22; i++) {
        const a = i * 0.63,
          r = scale * (2.08 - 0.066 * i);
        piece(
          "light",
          x + r * Math.sin(a),
          y + (1.65 + i * 0.257) * scale,
          z + r * Math.cos(a),
          palette[i % 4],
          0.125 * scale,
        );
      }
    }
  }
  const batches = [...chunks.values()].map(({ kind, items }) => {
    const [geo, mat] = shapes[kind],
      mesh = add(scene, new T.InstancedMesh(geo, mat, items.length));
    items.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    mesh.computeBoundingSphere();
    return mesh;
  });
  return (t: number, cam: T.Camera, low: boolean) => {
    time.value = t;
    for (const m of batches)
      m.visible =
        m.boundingSphere!.distanceToPoint(cam.position) < (low ? 70 : 150);
    for (const a of close)
      a.visible = a.position.distanceTo(cam.position) < (low ? 70 : 140);
    haze.forEach((p, i) => {
      const a = (t * 0.27 + i / 8) % 1;
      p.position.set(3 + 2 * a * a, 5.8 + 4 * a, 1 + 0.2 * Math.sin(6 * a));
      p.scale.setScalar(0.22 + 0.65 * a);
      p.material.opacity = 0.31 * (1 - a);
    });
  };
}
