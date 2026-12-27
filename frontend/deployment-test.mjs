import assert from "node:assert/strict";
import test from "node:test";

let run = 0;
async function config(origin, hosted = true) {
  process.env.VERCEL = hosted ? "1" : "0";
  if (origin === undefined) delete process.env.NEXT_PUBLIC_API_URL;
  else process.env.NEXT_PUBLIC_API_URL = origin;
  // Each scenario must evaluate the config with its own environment.
  const { default: settings } = await import(`./next.config.mjs?case=${++run}`);
  return settings.env.NEXT_PUBLIC_ACCOUNT_ORIGIN;
}

test("Vercel supports guest mode while local development keeps its API", async () => {
  assert.equal(await config(undefined), "");
  assert.equal(await config("  "), "");
  assert.equal(await config("", false), "http://localhost:8000");
  assert.equal(
    await config("https://api.example.org/"),
    "https://api.example.org",
  );
});

test("Vercel rejects malformed or insecure API origins", async () => {
  for (const origin of [
    "http://api.example.org",
    "https://localhost:8000",
    "https://api.example.org/api",
    "https://user:pass@api.example.org",
  ]) {
    await assert.rejects(config(origin), /NEXT_PUBLIC_API_URL/);
  }
});
