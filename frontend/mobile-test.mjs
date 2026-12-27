import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ args: ["--disable-webgl"] });
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(10000);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto(process.env.TEST_URL || "http://127.0.0.1:3000");
  await p.locator(".fallback").waitFor();
  for (const n of [
    "Arctic Silence",
    "Golden Sunrise",
    "Rainy Window",
    "Fireplace",
    "Cosmic Silence",
    "Midnight Void",
  ]) {
    await p.locator(".environment").click();
    await click(n);
    await p.locator(".environment").filter({ hasText: n }).waitFor();
  }
  await click("Toggle sound");
  await click("Menu");
  await click("Settings");
  await p.getByText("Reduced motion").click();
  await click("Menu");
  await click("Experience");
  await p.getByPlaceholder("Write a custom thought…").fill("Private");
  await click("Continue");
  await click("Breathing Mode");
  await click("Start melting");
  await p.waitForTimeout(600);
  const ring = await p.locator(".breath").boundingBox();
  assert.ok(Math.abs(ring.x + ring.width / 2 - 195) < 2);
  await p.screenshot({ path: "/tmp/mobile-play.jpg" });
  await click("Skip");
  await click("Create card");
  await p.getByRole("combobox").selectOption("0");
  await p.getByText("Before & after").click();
  for (const [format, w, h] of [
    ["0", 1080, 1920],
    ["2", 1920, 1080],
  ]) {
    await p.getByRole("combobox").selectOption(format);
    await p.waitForTimeout(400);
    assert.equal(
      await p
        .getByRole("checkbox", { name: "Include private thought" })
        .isChecked(),
      false,
    );
    const file = p.waitForEvent("download");
    await click("Save PNG");
    const bytes = await (
      await import("node:fs/promises")
    ).readFile(await (await file).path());
    assert.equal(bytes.readUInt32BE(16), w);
    assert.equal(bytes.readUInt32BE(20), h);
    assert.ok(bytes.length > 100000);
  }
  await click("Finish");
  assert.ok(
    !JSON.stringify(await p.evaluate(() => localStorage)).includes("Private"),
  );
  assert.deepEqual(errors, []);
  console.log("Mobile fallback passed");
} finally {
  await b.close();
}
