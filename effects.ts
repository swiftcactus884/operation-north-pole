import * as T from "three";
import { add, V } from "./models";

export function effects(city: T.Scene) {
  const sphere = new T.IcosahedronGeometry(1, 0);
  const particles = add(
    city,
    new T.InstancedMesh(sphere, new T.MeshBasicMaterial(), 384),
  );
  particles.frustumCulled = false;
  particles.count = 0;
  const pool = Array.from({ length: 384 }, () => ({
    pos: new V(),
    v: new V(),
    life: 0,
    size: 0,
    color: new T.Color(),
  }));
  let cursor = 0,
    low = false;
  function burst(origin: T.Vector3, color = "!#f5ffff", power = 4) {
    const count = (power > 5 ? 64 : 24) / (low ? 2 : 1);
    for (let i = 0; i < count; i++) {
      const p = pool[cursor++ % pool.length];
      p.pos.copy(origin);
      p.color.set(color.replace("!", ""));
      p.v
        .randomDirection()
        .multiplyScalar(power * (0.32 + 0.4 * Math.random()));
      if (power <= 5) p.v.y += 1.45;
      p.size = power > 5 ? 0.16 : 0.046 + 0.075 * Math.random();
      p.life = power > 5 ? 0.95 : 0.34 + Math.random() * 0.24;
    }
  }
  const dot = new T.Object3D();
  const footGeo = new T.CircleGeometry(1, 10);
  const prints = Array.from({ length: 36 }, () => {
    const mesh = add(
      city,
      new T.Mesh(
        footGeo,
        new T.MeshBasicMaterial({
          transparent: true,
          color: 0x46618a,
          depthWrite: false,
        }),
      ),
    );
    mesh.visible = false;
    mesh.scale.set(0.112, 0.205, 1);
    return { mesh, life: 0 };
  });
  let stride = 0;
  function step(pos: T.Vector3, dir: T.Vector3, ground: number) {
    const i = stride++,
      s = i % 2 ? -0.15 : 0.15,
      p = prints[i % (low ? 16 : prints.length)];
    p.mesh.position.set(pos.x + s * dir.z, ground + 0.013, pos.z - s * dir.x);
    p.mesh.rotation.set(-Math.PI / 2, Math.atan2(dir.x, dir.z), 0, "YXZ");
    p.life = 7;
  }
  const mist = Array.from({ length: 10 }, () => {
    const o = add(
      city,
      new T.Mesh(
        sphere,
        new T.MeshBasicMaterial({
          color: 0xe6f7ff,
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    o.visible = false;
    return { o, v: new V(), life: 0 };
  });
  let puff = 0;
  function breath(
    actor: T.Object3D,
    i: number,
    t: number,
    dt: number,
    cam: T.Camera,
  ) {
    const phase = (t + i * 0.77) % 3.1;
    if (
      phase >= dt ||
      !actor.visible ||
      actor.position.distanceTo(cam.position) > (low ? 9 : 17)
    )
      return;
    const p = mist[puff++ % mist.length];
    p.v.set(Math.sin(actor.rotation.y), 0, Math.cos(actor.rotation.y));
    p.o.position.copy(actor.position).addScaledVector(p.v, 0.46);
    p.o.position.y += 1.19;
    p.v.multiplyScalar(0.52);
    p.v.y = 0.34;
    p.life = 0.96;
  }
  function tick(dt: number, reduced: boolean) {
    low = reduced;
    let count = 0;
    for (const p of pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.pos.addScaledVector(p.v, dt);
      p.v.y -= 6 * dt;
      dot.position.copy(p.pos);
      dot.scale.setScalar(p.size * T.MathUtils.clamp(p.life * 5, 0, 1));
      dot.updateMatrix();
      particles.setMatrixAt(count, dot.matrix);
      particles.setColorAt(count++, p.color);
    }
    particles.count = count;
    particles.instanceMatrix.needsUpdate = true;
    if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
    for (const p of prints) {
      p.life -= dt;
      p.mesh.visible = p.life > 0;
      p.mesh.material.opacity = 0.32 * Math.min(1, Math.max(0, p.life / 4));
    }
    for (const p of mist) {
      p.life -= dt;
      p.o.visible = p.life > 0;
      if (!p.o.visible) continue;
      p.o.position.addScaledVector(p.v, dt);
      p.o.scale.setScalar(0.05 + 0.18 * (1 - p.life));
      p.o.material.opacity = p.life * 0.28;
    }
  }
  function clear() {
    for (const p of [...mist, ...prints, ...pool]) p.life = 0;
  }
  return { tick, step, breath, burst, clear };
}
