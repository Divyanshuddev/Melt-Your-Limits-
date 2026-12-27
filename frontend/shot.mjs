import { chromium } from "playwright";
let b = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
let page = await b.newPage({ viewport: { width: 1366, height: 850 } });
page.on("pageerror", (e) => console.log(e.message.slice(0, 500)));
page.on("console", (e) => {
  if (e.type() === "error") console.log(e.text().slice(0, 600));
});
await page.goto("http://127.0.0.1:3000", { timeout: 90000 });
await page.waitForTimeout(5000);
await page.screenshot({ path: "/tmp/landing.jpg" });
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(800);
await page.screenshot({ path: "/tmp/mobile.jpg" });
await b.close();
