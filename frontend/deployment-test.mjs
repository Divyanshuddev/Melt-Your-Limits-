import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";

function config(origin, hosted = true) {
  return spawnSync(process.execPath, ["next.config.mjs"], {
    encoding: "utf8",
    env: { VERCEL: hosted ? "1" : "0", NEXT_PUBLIC_API_URL: origin },
  });
}

test("Vercel requires a remote HTTPS API origin", () => {
  for (const origin of [
    "",
    "http://api.example.org",
    "https://localhost:8000",
    "https://api.example.org/api",
    "https://user:pass@api.example.org",
  ]) {
    const result = config(origin);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /NEXT_PUBLIC_API_URL/);
  }
  assert.equal(config("https://api.example.org/").status, 0);
  assert.equal(config("", false).status, 0);
});
