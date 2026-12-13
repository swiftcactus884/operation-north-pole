import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1024, height: 640 } });
  p.setDefaultTimeout(13000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.log(m.text().slice(-600));
    }
  });
  // Inject only in the test browser, keeping these helpers out of the distribution.
  await p.route(/\/city\.ts(\?.*)?$/, async (route) => {
    let r = await route.fetch();
    await route.fulfill({
      response: r,
      body:
        (await r.text()) +
        `
window.sim={
 position:()=>pos.toArray(),snapshot:()=>report("gifts"),
 hit:()=>shoot(pos.clone().add(up),new V(1,0,0),true),
 parcel:()=>{travel("Workshop");totals.throws++;shoot(npcs[1].p.clone().add(up),new V(1,0,0),false)},
 travel,
 view:(x,y,z,tx,ty,tz)=>{
 const cam=new T.PerspectiveCamera(57,1.6,.04,850);
 cam.position.set(x,y,z);cam.lookAt(tx,ty,tz);
 weather(8,.01,cam,-1,false)
 const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(800,500)
 r.render(city,cam);const src=r.domElement.toDataURL('image/jpeg',.85);r.dispose();r.forceContextLoss();return src
 }}
`,
    });
  });
  await p.goto(process.env.DEV_URL || "http://localhost:5173/");
  await p.waitForFunction(() => window.sim !== undefined);
  await p.waitForSelector("#terminal:visible");
  await p.click("#sample");
  await p.click("#solve");
  await p.click("#skip");
  await p.click("#part2");
  await p.click("#skip");
  await p.click("#leave");
  await p.waitForSelector("#hud:visible");
  const shot = async (name) => p.screenshot({ path: "check" + name + ".jpg" });
  await p.keyboard.press("e");
  await p.waitForSelector("#speech:visible");
  const line = await p.textContent("#speech");
  await shot("speech");
  await p.keyboard.press("e");
  await p.waitForFunction(
    (line) => document.querySelector("#speech").textContent !== line,
    line,
  );
  console.log("speech", line, await p.textContent("#speech"));
  await p.mouse.down();
  await p.mouse.up();
  await p.waitForFunction(() => window.sim.snapshot().hits === 1);
  assert.equal(await p.isVisible("#speech"), false);
  await p.waitForTimeout(350);
  await p.mouse.down();
  await p.mouse.up();
  await p.waitForFunction(() => window.sim.snapshot().knockouts === 1);
  await p.keyboard.press("m");
  await p.click("text=Park");
  await p.waitForTimeout(450);
  await shot("grove");
  for (const place of ["Highway", "Depot", "Workshop", "Park"]) {
    await p.evaluate((name) => window.sim.travel(name), place);
    const start = await p.evaluate(() => window.sim.position());
    await p.keyboard.down("w");
    await p.waitForTimeout(660);
    await p.keyboard.up("w");
    const stop = await p.evaluate(() => window.sim.position());
    assert.ok(start[2] - stop[2] > 0.4, place + " path blocked");
    if (place === "Workshop") await shot("tracks");
  }
  for (const [name, ...coords] of [
    ["cabin", -12, 5, 164, -20, 2, 182],
    ["station", -15, 3, 154, -19, 2, 145],
    ["welcome", 3, 3, 237, 0, 8, 214],
    ["streets", 0, 4, 80, 0, 6, 0],
    ["ring", 0, 2, -310, 90, 3, -310],
  ]) {
    const src = await p.evaluate((x) => window.sim.view(...x), coords);
    const fs = await import("node:fs");
    fs.writeFileSync(
      "check" + name + ".jpg",
      Buffer.from(src.split(",")[1], "base64"),
    );
  }
  for (let i = 1; i <= 10; i++) {
    await p.evaluate(() => window.sim.parcel());
    await p.waitForFunction((i) => window.sim.snapshot().gifts === i, i);
  }
  await p.waitForSelector("#stamp:visible");
  await p.waitForTimeout(950);
  await shot("report");
  console.log(await p.innerText("#letter"));
  const stats = await p.evaluate(() => window.sim.snapshot());
  assert.equal(stats.throws, 12);
  assert.equal(stats.hits, 12);
  assert.equal(stats.knockouts, 1);
  assert.equal(
    await p.textContent("#finding"),
    "Catastrophic Logistics Failure",
  );
  await p.click("#retry");
  await p.waitForFunction(() => document.pointerLockElement !== null);
  assert.equal(await p.evaluate(() => window.sim.snapshot().throws), 0);
  for (let i = 1; i <= 3; i++) {
    for (let j = 1; j <= 3; j++) {
      await p.evaluate(() => window.sim.hit());
      await p.waitForFunction(
        (j) =>
          document
            .querySelector("#life")
            .textContent.startsWith("♥".repeat(3 - j) + "♡".repeat(j)),
        j,
      );
    }
    if (i < 3)
      await p.waitForFunction(
        () =>
          !/(Frozen|Protected)/.test(
            document.querySelector("#life").textContent,
          ),
      );
  }
  await p.waitForSelector("#stamp:visible");
  assert.equal(await p.textContent("#finding"), "Repeated Refrigeration");
  console.log(await p.innerText("#letter"));
  await p.click("#deskReturn");
  assert.equal(await p.textContent("#answer"), "193050");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
