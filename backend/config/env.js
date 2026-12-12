/**
 * Central configuration.
 *
 * - Loads backend/.env FIRST (this file must be the first require in main.js).
 * - Validates everything once, at startup, and fails fast with a readable list.
 * - Every other file reads settings from here instead of process.env, so nothing
 *   is evaluated "too early" (the old dotenv-order bug) and nothing has an
 *   insecure fallback (the old "dev_secret_key" bug).
 */
const path = require("path");
const dotenv = require("dotenv");

dotenv.config({
  path: process.env.ENV_FILE || path.join(__dirname, "..", ".env"),
  quiet: true,
});

const env = process.env.NODE_ENV || "development";
const isProd = env === "production";
const errors = [];

const read = (name) => (process.env[name] || "").trim();

const required = (name) => {
  const value = read(name);
  if (!value) errors.push(`${name} is required`);
  return value;
};

const int = (name, fallback, { min = -Infinity, max = Infinity } = {}) => {
  const raw = read(name);
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    errors.push(`${name} must be an integer between ${min} and ${max}`);
    return fallback;
  }
  return value;
};

// ---- Core ----
const port = int("PORT", 5000, { min: 1, max: 65535 });
const clientOrigins = (read("CLIENT_URL") || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const trustProxy = int("TRUST_PROXY", isProd ? 1 : 0, { min: 0, max: 10 });

// Where published portfolios are reachable: <PUBLIC_BASE_URL>/p/<slug>
const publicBaseUrl = (read("PUBLIC_BASE_URL") || `http://localhost:${port}`).replace(/\/+$/, "");
try {
  const { protocol } = new URL(publicBaseUrl);
  if (protocol !== "http:" && protocol !== "https:") throw new Error();
  if (isProd && protocol !== "https:") errors.push("PUBLIC_BASE_URL must use https in production");
} catch {
  errors.push("PUBLIC_BASE_URL must be a valid http(s) URL");
}

// ---- Database ----
const mongoUri = required("MONGODB_URI");

// ---- Auth ----
const jwtSecret = required("JWT_SECRET");
if (jwtSecret && jwtSecret.length < 32) {
  errors.push("JWT_SECRET must be at least 32 characters");
}
const jwtExpiresIn = read("JWT_EXPIRES_IN") || "7d";
const bcryptRounds = int("BCRYPT_ROUNDS", 12, { min: 4, max: 15 });
if (isProd && bcryptRounds < 10) {
  errors.push("BCRYPT_ROUNDS must be at least 10 in production");
}

// ---- Cookie ----
const sameSite = (read("COOKIE_SAMESITE") || (isProd ? "none" : "lax")).toLowerCase();
if (!["lax", "strict", "none"].includes(sameSite)) {
  errors.push("COOKIE_SAMESITE must be lax, strict or none");
}
if (sameSite === "none" && !isProd) {
  errors.push("COOKIE_SAMESITE=none needs Secure cookies, which are only enabled in production");
}

// ---- Email ----
const smtp = {
  host: read("SMTP_HOST"),
  port: int("SMTP_PORT", 587, { min: 1, max: 65535 }),
  user: read("SMTP_USER"),
  pass: read("SMTP_PASS"),
  from: read("SMTP_FROM") || read("SMTP_USER"),
};
if (isProd) {
  if (!smtp.host) errors.push("SMTP_HOST is required in production");
  if (!smtp.user) errors.push("SMTP_USER is required in production");
  if (!smtp.pass) errors.push("SMTP_PASS is required in production");
}

// ---- Password reset ----
const reset = {
  ttlMs: int("RESET_CODE_TTL_MINUTES", 10, { min: 1, max: 60 }) * 60 * 1000,
  maxAttempts: int("RESET_MAX_ATTEMPTS", 5, { min: 1, max: 20 }),
  resendCooldownMs: int("RESET_RESEND_COOLDOWN_SECONDS", 60, { min: 0, max: 3600 }) * 1000,
};

// ---- AI ----
const ai = {
  groqApiKey: read("GROQ_API_KEY"),
  groqModel: read("GROQ_MODEL") || "llama-3.3-70b-versatile",
  geminiApiKey: read("GEMINI_API_KEY"),
  geminiModel: read("GEMINI_MODEL") || "gemini-2.5-flash",
  openaiApiKey: read("OPENAI_API_KEY"),
  openaiModel: read("OPENAI_MODEL") || "gpt-4o-mini",
};

if (errors.length) {
  throw new Error(
    `Invalid environment configuration:\n${errors.map((e) => `  - ${e}`).join("\n")}\n` +
      "See backend/.env.example"
  );
}

module.exports = Object.freeze({
  env,
  isProd,
  isTest: env === "test",
  port,
  clientOrigins,
  trustProxy,
  publicBaseUrl,
  mongoUri,
  jwt: Object.freeze({ secret: jwtSecret, expiresIn: jwtExpiresIn }),
  bcryptRounds,
  cookie: Object.freeze({ sameSite }),
  smtp: Object.freeze(smtp),
  reset: Object.freeze(reset),
  ai: Object.freeze(ai),
});