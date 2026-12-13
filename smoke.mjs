import { chromium, firefox } from "playwright";
import assert from "node:assert/strict";
const engine = process.argv[2] || "msedge";
const b = await (engine === "firefox" ? firefox : chromium).launch(
  engine === "firefox"
    ? {}
    : { channel: engine, args: ["--enable-unsafe-swiftshader"] },
);
try {
  const p = await b.newPage({ viewport: { width: 1024, height: 640 } });
  p.setDefaultTimeout(50000);
  p.on("pageerror", (e) => console.log("ERROR", e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 150));
  });
  const blocked = process.argv.includes("--blocked");
  if (blocked)
    await p.addInitScript(() => {
      Element.prototype.requestPointerLock = async () => {
        throw new DOMException("blocked", "NotAllowedError");
      };
    });
  await p.goto(process.env.URL || "http://127.0.0.1:5173/");
  const shot = async (name) => {
    console.log(name);
    await p.screenshot({ path: "check" + name + ".jpg", quality: 80 });
  };
  await p.waitForFunction(
    () => document.querySelector("#sample").onclick !== null,
  );
  await p.waitForSelector("#terminal:visible");
  await shot("desk");
  await p.fill("#ids", "1\\n2\\n3\\n4".replaceAll("\\n", "\n"));
  await p.click("#solve");
  assert.match(await p.textContent("#error"), /Tie/);
  await p.click("#sample");
  await p.click("#solve");
  assert.equal(await p.textContent("#answer"), "186276");
  await p.waitForFunction(() =>
    document.querySelector("#caption").textContent.includes("cargo"),
  );
  await p.waitForTimeout(2600);
  await shot("train");
  await p.click("#skip");
  await shot("result");
  const original = await p.inputValue("#ids");
  await p.click("#part2");
  assert.equal(await p.textContent("#answer"), "193050");
  assert.equal(await p.inputValue("#ids"), original);
  await p.click("#skip");
  await p.click("#part1");
  assert.equal(await p.textContent("#answer"), "186276");
  await p.click("#skip");
  assert.equal(await p.locator("#menu details").count(), 0);
  await p.click("#leave");
  await p.waitForSelector("#hud:visible");
  const locked = async () => {
    if (blocked) {
      await p.waitForSelector("#blocked:visible", { timeout: 5000 });
      assert.equal(await p.evaluate(() => document.pointerLockElement), null);
      await p.click("#limited");
    } else
      await p.waitForFunction(
        () => document.pointerLockElement === document.querySelector("#world"),
        null,
        { timeout: 5000 },
      );
  };
  await locked();
  await shot("city");
  await p.mouse.down();
  await p.mouse.up();
  await p.waitForFunction(
    () => document.querySelector("#toast").textContent.includes("Stunned"),
    null,
    { timeout: 5000 },
  );
  await p.waitForTimeout(350);
  await p.mouse.down();
  await p.mouse.up();
  await p.waitForFunction(
    () => document.querySelector("#toast").textContent.includes("Knocked out"),
    null,
    { timeout: 5000 },
  );
  await p.waitForTimeout(1900);
  await p.waitForFunction(() =>
    /\d{3,} pts/.test(document.querySelector("#score").textContent),
  );
  console.log(await p.textContent("#score"));
  await p.keyboard.press("Escape");
  await p.waitForFunction(
    () => !document.pointerLockElement && document.querySelector("#menu").open,
    null,
    { timeout: 5000 },
  );
  assert.equal(await p.locator(".badge small").count(), 7);
  await p.click("#resume");
  await locked();
  if (!blocked) {
    await p.mouse.move(2800, 320, { steps: 12 });
    await locked();
  }
  await p.keyboard.press("m");
  await p.click("text=Park");
  await p.waitForTimeout(1000);
  await locked();
  await shot("park");
  await p.keyboard.press("r");
  await p.waitForSelector("#result:visible");
  assert.equal(await p.textContent("#answer"), "186276");
  console.log("ok");
} finally {
  await b.close();
}
