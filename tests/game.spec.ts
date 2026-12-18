import { test, expect } from "@playwright/test";
test("gate, drag, clear, powers, death, restart and persistence", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (res) => {
    if (res.status() >= 400) console.warn(res.url(), res.status());
  });
  page.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text());
  });
  await page.goto("/");
  await expect(page.locator("#enter")).toContainText("18+", { timeout: 30000 });
  await page.click("#settings");
  await page.selectOption("#quality", "0");
  await page.check("#skip");
  await page.click("#back");
  await page.click("#enter");
  const tray = await page.locator("#tray").boundingBox(),
    slab = await page.locator("#slab").boundingBox();
  const [w, h] = await page.evaluate(() => {
    const n = window.game.g[64];
    let w = 0,
      h = 0;
    for (let i = 0; i < 16; i++)
      if ((n >> i) & 1) {
        w = Math.max(w, (i % 4) + 1);
        h = (i >> 2) + 1;
      }
    return [w, h];
  });
  await page.mouse.move(tray!.x + tray!.width / 6, tray!.y + tray!.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    slab!.x + (w * slab!.width) / 16,
    slab!.y + (h * slab!.width) / 16,
  );
  await page.mouse.up();
  await expect(page.locator("#score")).not.toHaveText("0000");
  await page.evaluate(() => {
    const { g, rules, a, move } = window.game;
    rules.start(3);
    for (let i = 0; i < 8; i++) {
      g[64] = 1;
      g[67] = 7;
      a.slot = 0;
      a.x = i;
      a.y = 0;
      move(-1, 0);
    }
    a.slot = -1;
  });
  await page.waitForFunction(() => !window.game.a.busy);
  await expect(page.locator("#score")).toHaveText("0058");
  for (let k = 0; k < 8; k++) {
    const left = await page.evaluate((k) => {
      const { g, rules, a, move } = window.game;
      rules.start(4);
      g[64] = 51;
      a.slot = 0;
      a.x = 3;
      a.y = 3;
      move(-1, 0);
      a.slot = -1;
      g[74] = 1;
      move(k, 27);
      return g[74];
    }, k);
    expect(left).toBe(0);
    await page.waitForFunction(() => !window.game.a.busy);
  }
  await page.evaluate(() => {
    window.game.g[75] = 1;
  });
  await page.click("#retry");
  await expect(page.locator("#score")).toHaveText("0000");
  await page.reload();
  await expect(page.locator("#enter")).toHaveText("Play");
  expect(errors).toEqual([]);
});
