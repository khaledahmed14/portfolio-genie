const AppError = require("../utils/appError");

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const OPENAI_MODEL = "gpt-4o-mini";

const systemInstruction = `You are a portfolio website generator.
Return ONLY a valid JSON object, with no markdown and no text outside the JSON.
The JSON must have exactly these keys:
{
  "html": "...",
  "css": "...",
  "js": "...",
  "summary": "..."
}
"html" is the body markup of a single-page portfolio. "css" is its stylesheet. "js" is its script.
"summary" is a short description of what was generated.`;

function buildUserPrompt({ intake, config, repositories }) {
  const sections = (config.sections || [])
    .filter((s) => s.enabled)
    .map((s) => s.title);
  const repos = (repositories || [])
    .slice(0, config.projectCount || 6)
    .map((r) => `${r.name} (${r.language || "n/a"}, ${r.stars || 0} stars)`);

  return [
    `Name: ${intake.name}`,
    `Job title: ${intake.title}`,
    `Bio: ${intake.bio || ""}`,
    `Skills: ${(intake.skills || []).join(", ")}`,
    `Links: email=${intake.email || ""}, linkedin=${intake.linkedin || ""}, twitter=${intake.twitter || ""}, website=${intake.website || ""}`,
    `Sections to include: ${sections.join(", ")}`,
    `Projects: ${repos.join("; ") || "none"}`,
    `Theme: ${config.toggles && config.toggles.darkByDefault ? "dark" : "light"}`,
    `Show GitHub stars: ${Boolean(config.toggles && config.toggles.showStars)}`,
    `Show contact form: ${Boolean(config.toggles && config.toggles.showContactForm)}`,
  ].join("\n");
}

function parseModelJson(text) {
  const cleaned = String(text)
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (_err) {
    throw new AppError("AI returned an invalid response", 502);
  }
  const { html, css, js, summary } = parsed || {};
  if (![html, css, js, summary].every((v) => typeof v === "string")) {
    throw new AppError("AI response is missing html, css, js or summary", 502);
  }
  return { html, css, js, summary };
}

async function requestAI(provider, url, options) {
  try {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(60000) });
    if (!response.ok) {
      throw new AppError(`${provider} API request failed (${response.status})`, 502);
    }
    return await response.json();
  } catch (err) {
    if (err.isOperational) throw err;
    throw new AppError(`${provider} API is unreachable or timed out`, 502);
  }
}

async function callGemini(userPrompt) {
  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const data = await requestAI("Gemini", `${url}?key=${process.env.GEMINI_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });
  const text =
    data.candidates &&
    data.candidates[0] &&
    data.candidates[0].content &&
    data.candidates[0].content.parts &&
    data.candidates[0].content.parts[0] &&
    data.candidates[0].content.parts[0].text;
  return parseModelJson(text);
}

async function callOpenAI(userPrompt) {
  const data = await requestAI("OpenAI", OPENAI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: userPrompt },
      ],
    }),
  });
  const text =
    data.choices && data.choices[0] && data.choices[0].message.content;
  return parseModelJson(text);
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildFallback({ intake, config, repositories }) {
  const dark = Boolean(config.toggles && config.toggles.darkByDefault);
  const skills = (intake.skills || [])
    .map((s) => `<li>${escapeHtml(s)}</li>`)
    .join("");
  const projects = (repositories || [])
    .slice(0, config.projectCount || 6)
    .map(
      (r) =>
        `<li>${escapeHtml(r.name)} - ${escapeHtml(r.language)}${
          config.toggles && config.toggles.showStars ? ` (${Number(r.stars) || 0} stars)` : ""
        }</li>`
    )
    .join("");

  return {
    html: `<header><h1>${escapeHtml(intake.name)}</h1><h2>${escapeHtml(intake.title)}</h2></header>
<main><section id="about"><p>${escapeHtml(intake.bio)}</p></section>
<section id="skills"><h3>Skills</h3><ul>${skills}</ul></section>
<section id="projects"><h3>Projects</h3><ul>${projects}</ul></section>
<section id="contact"><a href="mailto:${escapeHtml(intake.email)}">${escapeHtml(intake.email)}</a></section></main>`,
    css: `body{font-family:system-ui,sans-serif;margin:0;padding:2rem;background:${dark ? "#111" : "#fff"};color:${dark ? "#eee" : "#111"}}`,
    js: `console.log("Portfolio loaded");`,
    summary: "Placeholder portfolio generated without an AI key.",
  };
}

async function generatePortfolioCode({ intake, config, repositories }) {
  const safeConfig = config || {};
  const userPrompt = buildUserPrompt({
    intake,
    config: safeConfig,
    repositories,
  });

  if (process.env.GEMINI_API_KEY) return callGemini(userPrompt);
  if (process.env.OPENAI_API_KEY) return callOpenAI(userPrompt);

  // TODO: Connect production AI API key
  return buildFallback({ intake, config: safeConfig, repositories });
}

function preparePortfolioDeployment({ portfolioCode, repoName, intake }) {
  if (!portfolioCode || !portfolioCode.html) {
    throw new AppError("Generated portfolio code is required", 400);
  }
  const safeRepo = String(repoName || "")
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!safeRepo) throw new AppError("Repository name is required", 400);

  const githubUsername = (intake && intake.githubUsername) || "your-username";

  const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml((intake && intake.name) || "Portfolio")}</title>
<link rel="stylesheet" href="styles.css">
</head>
<body>
${portfolioCode.html}
<script src="script.js"></script>
</body>
</html>`;

  const readme = `# ${safeRepo}\n\n${portfolioCode.summary || "Generated portfolio."}\n`;

  return {
    repoName: safeRepo,
    files: [
      { path: "index.html", content: indexHtml },
      { path: "styles.css", content: portfolioCode.css || "" },
      { path: "script.js", content: portfolioCode.js || "" },
      { path: "README.md", content: readme },
    ],
    // TODO: Connect real publishing with the GitHub API
    previewUrl: `https://${encodeURIComponent(githubUsername)}.github.io/${safeRepo}`,
  };
}

module.exports = { generatePortfolioCode, preparePortfolioDeployment };