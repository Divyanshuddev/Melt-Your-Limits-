import { chromium } from "playwright";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const b = await chromium.launch({ args: ["--disable-webgl"] });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(12000);
  p.on("dialog", (d) => d.accept());
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const address = "test-" + randomUUID() + "@example.org",
    password = randomUUID();
  const enter = async (register) => {
    await click("Journey");
    await p.getByText("Sign in or register to sync").click();
    if (register) await click("Create account");
    await p.getByPlaceholder("Email").fill(address);
    await p.locator('input[type="password"]').fill(password);
    await click(register ? "Register" : "Sign in");
    await p.getByText(address).waitFor();
  };
  await p.goto("http://127.0.0.1:3000");
  await enter(true);
  await click("Begin Your Journey");
  await click("Stress");
  await click("Continue");
  await click("Breathing Mode");
  await click("Start melting");
  await click("Skip");
  await p.getByPlaceholder("My next step…").fill("Make tea");
  await click("Save action");
  await p.getByText("Make tea").waitFor();
  await click("Sign out");
  await click("Home");
  await enter(false);
  await p.getByText("Make tea").waitFor();
  assert.ok(
    !JSON.stringify(await p.evaluate(() => localStorage)).includes("Make tea"),
  );
  await click("Delete account");
  await p.getByText("Sign in or register to sync").waitFor();
  console.log("Registration, sync, login, guest isolation and deletion passed");
} finally {
  await b.close();
}
