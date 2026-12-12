/**
 * Turns the generated {html, css, js} into ONE self-contained HTML document, and
 * defines how that document is allowed to behave.
 *
 * Generated code is untrusted (it comes from an AI model fed with user text), so:
 *  - the public route serves it with a CSP that includes `sandbox` (no access to
 *    this site's cookies/storage/API) and `connect-src 'none'` (no network calls);
 *  - the same CSP is embedded as a <meta> tag, so the in-app preview iframe and a
 *    downloaded index.html carry the same restrictions;
 *  - the user's chosen colors are injected AFTER the generated CSS, so the model
 *    can never override them.
 */
const { DEFAULT_COLORS } = require("./portfolioDefaults");

const HEX = /^#[0-9a-f]{6}$/i;

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// ---- colors ----
const channel = (v) => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
const contrast = (l1, l2) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

// Text color (black or white) that is most readable on top of `hex`.
const onColor = (hex) => {
  const l = luminance(hex);
  return contrast(l, 1) >= contrast(l, 0) ? "#ffffff" : "#0b0b0b";
};

const safeColor = (value, fallback) => (HEX.test(String(value || "")) ? String(value).toLowerCase() : fallback);

function themeCss({ primaryColor, secondaryColor, backgroundColor }) {
  const primary = safeColor(primaryColor, DEFAULT_COLORS.primaryColor.toLowerCase());
  const secondary = safeColor(secondaryColor, DEFAULT_COLORS.secondaryColor.toLowerCase());
  const bg = safeColor(
    backgroundColor,
    (DEFAULT_COLORS.backgroundColor || "#0b0f19").toLowerCase()
  );
  return (
    `:root{--primary:${primary};--secondary:${secondary};--bg:${bg};` +
    `--on-primary:${onColor(primary)};--on-secondary:${onColor(secondary)};--on-bg:${onColor(bg)}}` +
    `html,body{min-height:100%;background-color:var(--bg);color:var(--on-bg);overflow-x:hidden}`
  );
}

// ---- security policy ----
const DOCUMENT_CSP = [
  "default-src 'none'",
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com data:",
  "img-src https: http: data:",
  "script-src 'unsafe-inline'",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-src 'none'",
].join("; ");

// Headers for the public /p/<slug> route. `sandbox` gives the page a unique origin.
const PUBLIC_DOCUMENT_HEADERS = Object.freeze({
  "Content-Type": "text/html; charset=utf-8",
  "Content-Security-Policy": `${DOCUMENT_CSP}; sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox`,
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "public, max-age=60",
});

// ---- assembly ----
// The model is asked for body markup only, but be tolerant if it returns a full page.
function extractBody(html) {
  const source = String(html || "");
  const body = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(source);
  const inner = body
    ? body[1]
    : source
        .replace(/<!doctype[^>]*>/gi, "")
        .replace(/<head[\s\S]*?<\/head>/gi, "")
        .replace(/<\/?(html|body)[^>]*>/gi, "");
  return inner
    .replace(/<meta[^>]+http-equiv\s*=\s*["']?refresh[^>]*>/gi, "") // no redirects
    .replace(/<base\b[^>]*>/gi, "");
}

function buildDocument({ title, html, css, js, primaryColor, secondaryColor, backgroundColor }) {
  const safeCss = String(css || "").replace(/<\/style/gi, "<\\/style");
  const safeJs = String(js || "").replace(/<\/script/gi, "<\\/script");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="Content-Security-Policy" content="${DOCUMENT_CSP}">
<title>${escapeHtml(title || "Portfolio")}</title>
<style>${safeCss}</style>
<style id="theme-colors">${themeCss({ primaryColor, secondaryColor, backgroundColor })}</style>
</head>
<body>
${extractBody(html)}
<script>${safeJs}</script>
</body>
</html>`;
}

module.exports = {
  buildDocument,
  themeCss,
  onColor,
  escapeHtml,
  PUBLIC_DOCUMENT_HEADERS,
  DOCUMENT_CSP,
};