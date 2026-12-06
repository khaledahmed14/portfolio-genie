// Mirrors the frontend helpers in src/utils/Links.ts so the generated site
// links to exactly what the live preview showed. Only http(s) and mailto survive.
const SCHEME_RE = /^[a-z][a-z\d+.-]*:/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toSafeUrl(raw) {
  const value = String(raw || "").trim();
  if (!value) return null;
  const candidate = SCHEME_RE.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function toSocialUrl(raw, host) {
  const value = String(raw || "").trim();
  if (!value) return null;
  if (value.startsWith("@")) {
    const handle = value.slice(1).trim().replace(/^\/+/, "");
    return handle ? toSafeUrl(`${host.replace(/\/+$/, "")}/${handle}`) : null;
  }
  return toSafeUrl(value);
}

function toMailto(raw) {
  const value = String(raw || "").trim();
  return EMAIL_RE.test(value) ? `mailto:${value}` : null;
}

module.exports = { toSafeUrl, toSocialUrl, toMailto };
