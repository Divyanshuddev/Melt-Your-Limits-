import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ args: ["--disable-webgl"] });
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(8500);
  await page.goto("http://127.0.0.1:3000");
  await page.locator(".fallback").waitFor();
  async function tabTo(label) {
    const target = page.getByRole("button", { name: label, exact: true });
    await target.waitFor();
    for (let i = 0; i < 24; i++) {
      if (await target.evaluate((e) => e === document.activeElement)) return;
      await page.keyboard.press("Tab");
    }
    throw Error("Tab navigation did not reach " + label);
  }
  for (const label of [
    "Begin Your Journey",
    "Fear of failure",
    "Continue",
    "Touch to Melt",
    "Start melting",
  ]) {
    await tabTo(label);
    await page.keyboard.press("Enter");
  }
  await tabTo("Press and hold the ice");
  await page.keyboard.down("Space");
  await page.waitForTimeout(500);
  await page.keyboard.up("Space");
  const progress = () => page.locator("progress").evaluate((e) => e.value);
  assert.ok((await progress()) > 0);
  await page.keyboard.press("Escape");
  await page.getByText("Paused").waitFor();
  const stopped = await progress();
  await page.waitForTimeout(300);
  assert.equal(await progress(), stopped);
  await tabTo("Exit");
  await page.keyboard.press("Enter");
  await page.getByText("Begin Your Journey").waitFor();
  console.log("Keyboard flow passed");
} finally {
  await browser.close();
}
