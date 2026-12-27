const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
const hosted = process.env.VERCEL === "1";
const invalid =
  "Set NEXT_PUBLIC_API_URL to the HTTPS Render origin without /api.";

let accountOrigin = hosted ? "" : "http://localhost:8000";
if (raw) {
  if (!URL.canParse(raw)) throw new Error(invalid);
  const url = new URL(raw);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    (hosted &&
      (url.protocol !== "https:" ||
        /^(localhost$|127\.|\[::1\])/.test(url.hostname)))
  )
    throw new Error(invalid);
  accountOrigin = url.origin;
}

export default {
  devIndicators: false,
  env: { NEXT_PUBLIC_ACCOUNT_ORIGIN: accountOrigin },
};
