/**
 * Turns the generated {html, css, js} into ONE self-contained HTML document, and
 * enforces a consistent, responsive page layout shell so generated output always
 * sits inside clean margins, spacing, grids, and readable contrast.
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
  const darkBg = luminance(bg) < 0.25;
  const surface = darkBg
    ? "color-mix(in srgb, var(--on-bg) 5%, var(--bg))"
    : "#ffffff";
  const surfaceAlt = darkBg
    ? "color-mix(in srgb, var(--on-bg) 8%, var(--bg))"
    : "#f8fafc";
  const borderCol = darkBg
    ? "color-mix(in srgb, var(--on-bg) 14%, transparent)"
    : "rgba(15, 23, 42, 0.12)";
  const mutedText = darkBg
    ? "color-mix(in srgb, var(--on-bg) 76%, transparent)"
    : "#475569";

  return [
    `:root{--primary:${primary};--secondary:${secondary};--bg:${bg};`,
    `--on-primary:${onColor(primary)};--on-secondary:${onColor(secondary)};--on-bg:${onColor(bg)};`,
    `--surface:${surface};--surface-alt:${surfaceAlt};--border:${borderCol};--muted:${mutedText}}`,
  ].join("");
}

// Fixed page layout shell applied after generated CSS so spacing, margins,
// responsive grids, chips, and forms remain structured and readable.
const PAGE_LAYOUT_CSS = `
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth;overflow-x:hidden;max-width:100%}
body{
  margin:0;
  padding:0;
  overflow-x:hidden;
  max-width:100%;
  font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  line-height:1.65;
  text-align:start;
  background-color:var(--bg);
  color:var(--on-bg);
  -webkit-font-smoothing:antialiased;
}
body > header,
body > main,
body > section,
body > footer{
  width:100%;
  max-width:100%;
  text-align:start;
}
body > header > *,
body > main > section > *,
body > section > *,
body > footer > *{
  width:100%;
  max-width:1120px;
  margin-left:auto;
  margin-right:auto;
  padding-left:clamp(20px,4vw,44px);
  padding-right:clamp(20px,4vw,44px);
  text-align:start;
}
body > header{
  padding-top:clamp(44px,6vw,68px);
  padding-bottom:clamp(36px,5vw,52px);
  border-bottom:1px solid var(--border);
  background:
    radial-gradient(900px 320px at 15% 0%,color-mix(in srgb,var(--primary) 16%,transparent),transparent 70%),
    linear-gradient(160deg,color-mix(in srgb,var(--primary) 7%,transparent),color-mix(in srgb,var(--secondary) 6%,transparent));
}
body > main > section,
body > section{
  padding-top:clamp(36px,5vw,52px);
  padding-bottom:clamp(36px,5vw,52px);
  border-bottom:1px solid color-mix(in srgb,var(--on-bg) 8%,transparent);
}
body > main > section:last-child,
body > section:last-of-type{
  border-bottom:0;
}
h1,h2,h3,h4,p,ul,ol{margin-top:0;text-align:start}
h1{font-size:clamp(1.85rem,4vw,2.75rem);line-height:1.18;letter-spacing:-.02em;margin-bottom:8px}
h2{font-size:clamp(1.3rem,2.4vw,1.6rem);line-height:1.25;letter-spacing:-.015em;margin-bottom:20px;padding-bottom:8px;border-bottom:2px solid var(--primary);display:inline-block}
h3{font-size:1.08rem;line-height:1.35;margin-bottom:8px}
p{max-width:74ch;color:inherit;margin-left:0;margin-right:0}
img{max-width:100%;height:auto;display:block}
img.avatar,.hero .avatar{
  width:104px;
  height:104px;
  min-width:104px;
  min-height:104px;
  max-width:104px;
  max-height:104px;
  border-radius:999px;
  object-fit:cover;
  object-position:center top;
  border:3px solid var(--primary);
  flex-shrink:0;
}
.grid,[class*="grid"]{
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));
  gap:20px;
  align-items:stretch;
  justify-items:stretch;
}
.card,[class*="card"],article{
  background:var(--surface);
  color:var(--on-bg);
  border:1px solid var(--border);
  border-radius:16px;
  padding:20px;
  display:flex;
  flex-direction:column;
  justify-content:space-between;
  gap:12px;
  min-width:0;
  text-align:start;
  box-shadow:0 6px 20px rgba(0,0,0,.06);
}
.card p,[class*="card"] p,article p{
  color:var(--on-bg);
  opacity:.9;
  font-size:.94rem;
  line-height:1.6;
  margin-bottom:0;
}
.chips,.skills-list,[class*="skill"] ul,[class*="chip"] ul{
  display:flex;
  flex-wrap:wrap;
  justify-content:flex-start;
  gap:10px;
  padding:0;
  margin:0;
  list-style:none;
}
.chip,.badge,.tag,.pill,[class*="chip"],[class*="badge"],[class*="tag"],[class*="pill"]{
  display:inline-flex;
  align-items:center;
  gap:6px;
  width:fit-content;
  max-width:100%;
  padding:6px 13px;
  border-radius:999px;
  font-size:.82rem;
  font-weight:600;
  line-height:1.2;
  background:color-mix(in srgb,var(--secondary) 15%,var(--surface));
  color:var(--on-bg);
  border:1px solid color-mix(in srgb,var(--secondary) 38%,var(--border));
}
a{color:var(--primary);text-decoration:none}
a:hover{text-decoration:underline}
.btn,button,[type="submit"]{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:8px;
  width:fit-content;
  max-width:100%;
  padding:11px 20px;
  border-radius:12px;
  border:0;
  background:var(--primary);
  color:var(--on-primary);
  font:600 .92rem/1.2 inherit;
  cursor:pointer;
  text-decoration:none;
}
.btn:hover,button:hover,[type="submit"]:hover{opacity:.92;text-decoration:none}
form{
  display:grid;
  grid-template-columns:1fr;
  gap:14px;
  width:100%;
  max-width:600px;
  margin-top:16px;
  margin-left:0;
  margin-right:auto;
  padding:22px;
  border-radius:16px;
  border:1px solid var(--border);
  background:var(--surface);
}
label{
  display:grid;
  grid-template-columns:1fr;
  gap:6px;
  width:100%;
  font-size:.88rem;
  font-weight:600;
  color:var(--on-bg);
}
input,textarea,select{
  width:100%;
  max-width:100%;
  padding:11px 14px;
  border-radius:10px;
  border:1px solid var(--border);
  background:var(--surface-alt);
  color:var(--on-bg);
  font:400 .94rem/1.4 inherit;
}
textarea{min-height:110px;resize:vertical}
a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{
  outline:3px solid var(--secondary);
  outline-offset:2px;
}
footer{
  padding-top:28px;
  padding-bottom:36px;
  text-align:center;
  font-size:.85rem;
  color:var(--muted);
  border-top:1px solid var(--border);
}
`;

// Final override applied last in <head> so layout padding never squeezes images or hero items.
const AVATAR_LOCK_CSS = `
section.hero,
header.hero{
  display:flex !important;
  align-items:center !important;
  gap:24px !important;
  flex-wrap:wrap !important;
  padding-left:clamp(20px,4vw,44px) !important;
  padding-right:clamp(20px,4vw,44px) !important;
}
section.hero > *:not(img):not(.avatar),
header.hero > *:not(img):not(.avatar){
  flex:1 1 240px !important;
  min-width:0 !important;
  width:auto !important;
  margin-left:0 !important;
  margin-right:0 !important;
  padding-left:0 !important;
  padding-right:0 !important;
}
body img,
body header img,
body .hero img,
body img.avatar,
body .avatar{
  padding:0 !important;
}
body header img,
body .hero img,
body img.avatar,
body .avatar{
  width:104px !important;
  height:104px !important;
  min-width:104px !important;
  max-width:104px !important;
  min-height:104px !important;
  max-height:104px !important;
  aspect-ratio:1 / 1 !important;
  border-radius:999px !important;
  object-fit:cover !important;
  object-position:center top !important;
  flex-grow:0 !important;
  flex-shrink:0 !important;
  flex-basis:104px !important;
}
`;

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

function normalizeTextForCompare(str) {
  return String(str || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

// Removes duplicate bio/about paragraphs inside <header> so the bio is not
// repeated under the hero name when an About section already renders it.
function deduplicateHeaderBio(html) {
  let out = String(html || "");
  const sections = [...out.matchAll(/<section\b[^>]*>([\s\S]*?)<\/section>/gi)];
  const aboutTexts = sections
    .map((m) => m[1])
    .filter((inner) => /\babout\b/i.test(inner))
    .flatMap((inner) => [...inner.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((p) => normalizeTextForCompare(p[1])))
    .filter((t) => t.length >= 25);

  if (!aboutTexts.length) return out;

  out = out.replace(/(<header\b[^>]*>)([\s\S]*?)(<\/header>)/gi, (full, openTag, headerInner, closeTag) => {
    const cleanedInner = headerInner.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (pMatch, pBody) => {
      const normP = normalizeTextForCompare(pBody);
      const isDuplicateAbout = aboutTexts.some(
        (aboutText) =>
          normP.length >= 25 &&
          (aboutText === normP || aboutText.includes(normP) || normP.includes(aboutText))
      );
      return isDuplicateAbout ? "" : pMatch;
    });
    return `${openTag}${cleanedInner}${closeTag}`;
  });

  return out;
}

// Removes stray literal "\n" sequences sitting as raw text between HTML tags.
function stripStrayNewlineLiterals(html) {
  return String(html || "").replace(/>\s*(?:\\n)+\s*</g, "><");
}

// Repairs malformed avatar src attributes that mixed a real URL with SVG/URI fragments
// and removes leaked SVG/attribute fragments rendered as plain text.
function cleanBrokenAvatarMarkup(html) {
  let out = String(html || "");
  out = out.replace(/<img\b([^>]*)>/gi, (fullTag, attrs) => {
    const srcMatch = /\bsrc\s*=\s*"([^"]*)"/i.exec(attrs);
    if (!srcMatch) return fullTag;
    const rawSrc = srcMatch[1];
    if (!/xmlns|viewBox|%3Csvg|data:image\/svg\+xml/i.test(rawSrc)) return fullTag;

    const cleanUrlMatch =
      /^(https?:\/\/[^\s"'<>]+|data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+)/i.exec(
        rawSrc.trim()
      );
    if (!cleanUrlMatch) return "";

    const cleanedAttrs = attrs.replace(
      /\bsrc\s*=\s*"[^"]*"/i,
      `src="${cleanUrlMatch[1]}"`
    );
    return `<img${cleanedAttrs}>`;
  });

  out = out.replace(/>\s*"[^"]*(?:%3Csvg|%3C\/svg|%3Ctext|Avatar)[^<]*</gi, "><");
  return out;
}

// ---- assembly ----
function extractBody(html) {
  const source = String(html || "");
  const body = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(source);
  const inner = body
    ? body[1]
    : source
        .replace(/<!doctype[^>]*>/gi, "")
        .replace(/<head[\s\S]*?<\/head>/gi, "")
        .replace(/<\/?(html|body)[^>]*>/gi, "");
  const sanitized = inner
    .replace(/<meta[^>]+http-equiv\s*=\s*["']?refresh[^>]*>/gi, "")
    .replace(/<base\b[^>]*>/gi, "");
  return cleanBrokenAvatarMarkup(stripStrayNewlineLiterals(deduplicateHeaderBio(sanitized)));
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
<style id="page-layout-shell">${PAGE_LAYOUT_CSS}</style>
<style id="avatar-lock">${AVATAR_LOCK_CSS}</style>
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