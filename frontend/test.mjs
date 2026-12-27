import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  p.on("pageerror", (e) => console.log("ERROR", e));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 300));
  });
  await p.goto(process.env.TEST_URL || "http://127.0.0.1:3000", {
    timeout: 90000,
  });
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).click({ timeout: 13000 });
  await p.waitForTimeout(3500);
  await p.screenshot({ path: "/tmp/home.jpg" });
  const modes = [
    "Touch to Melt",
    "Focus Mode",
    "Breathing Mode",
    "Sunlight Mode",
  ].filter((m) => !process.env.MODE || m === process.env.MODE);
  assert.ok(modes.length > 0);
  for (const mode of modes) {
    console.log("Start", mode);
    await click("Begin Your Journey");
    await click("Self-doubt");
    await click("Continue");
    await click(mode);
    if (mode === "Focus Mode") await p.getByRole("combobox").selectOption("1");
    await click("Start melting");
    await click("Pause");
    await click("Resume");
    if (mode === "Touch to Melt") {
      await p.mouse.move(600, 390);
      await p.mouse.down();
    }
    if (mode === "Breathing Mode") await click("Breathe normally");
    if (mode === "Sunlight Mode") await p.getByRole("slider").press("End");
    await p.waitForTimeout(3900);
    await p.screenshot({ path: "/tmp/" + mode.split(" ")[0] + ".jpg" });
    assert.ok((await p.locator("progress").evaluate((e) => e.value)) > 0);
    if (mode === "Touch to Melt") {
      await p.waitForTimeout(5400);
      await p.screenshot({ path: "/tmp/late.jpg" });
    }
    await p
      .getByText("YOU ARE NOT FROZEN ANYMORE.")
      .waitFor({ timeout: 80000 });
    await p.mouse.up();
    console.log("Finished", mode);
    if (mode === "Touch to Melt") {
      await click("Create card");
      const download = p.waitForEvent("download");
      await click("Save PNG");
      await (await download).saveAs("/tmp/card.png");
      const video = p.waitForEvent("download");
      await click("Save melt video");
      await (await video).saveAs("/tmp/melt.webm");
    } else if (mode === "Focus Mode") {
      await p.getByPlaceholder("My next step…").fill("Read one page");
      await click("Save action");
      await p.getByText("Read one page").click();
      await click("Home");
      continue;
    }
    await click("Finish");
  }
  const stored = await p.evaluate(() => localStorage.journey);
  assert.equal(JSON.parse(stored).sessions.length, modes.length);
  assert.ok(!stored.includes("Self-doubt"));
  await click("Settings");
  await p.getByRole("combobox").first().selectOption("1");
  await p.getByText("ग्राफ़िक्स").waitFor();
  console.log("PASS");
} finally {
  await browser.close();
}
