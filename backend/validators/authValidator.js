const Joi = require("joi");

const GITHUB_URL_REGEX =
  /^https?:\/\/(www\.)?github\.com\/[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\/?$/i;

const GITHUB_USERNAME_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;

const normalizeGithubProfileUrl = (raw) => {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";

  if (GITHUB_USERNAME_REGEX.test(trimmed)) {
    return `https://github.com/${trimmed}`;
  }

  try {
    const parsed = new URL(
      /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    );
    const host = parsed.hostname.toLowerCase();
    if (host !== "github.com" && host !== "www.github.com") return null;
    const username = parsed.pathname.split("/").filter(Boolean)[0] || "";
    if (!GITHUB_USERNAME_REGEX.test(username)) return null;
    return `https://github.com/${username}`;
  } catch {
    return null;
  }
};

const email = () =>
  Joi.string().trim().lowercase().email().max(254).required().messages({
    "string.email": "Please enter a valid email address",
    "string.max": "Email is too long",
    "any.required": "Email is required",
    "string.empty": "Email is required",
    "string.base": "Email is required",
  });

const newPasswordRule = (label) =>
  Joi.string().min(8).max(30).required().messages({
    "string.min": `${label} must be at least 8 characters long`,
    "string.max": `${label} must not exceed 30 characters`,
    "any.required": `${label} is required`,
    "string.empty": `${label} is required`,
    "string.base": `${label} is required`,
  });

const passcode = () =>
  Joi.string()
    .trim()
    .pattern(/^\d{6}$/)
    .required()
    .messages({
      "string.pattern.base": "Passcode must be exactly 6 digits",
      "any.required": "Passcode is required",
      "string.empty": "Passcode is required",
      "string.base": "Passcode must be a 6-digit string",
    });

const registerSchema = Joi.object({
  name: Joi.string().trim().min(3).max(60).required().messages({
    "string.min": "Name must be at least 3 characters long",
    "string.max": "Name must not exceed 60 characters",
    "any.required": "Name is required",
    "string.empty": "Name is required",
    "string.base": "Name is required",
  }),
  email: email(),
  password: newPasswordRule("Password"),
  rePassword: Joi.string().valid(Joi.ref("password")).required().messages({
    "any.only": "Passwords do not match",
    "any.required": "Please confirm your password",
    "string.empty": "Please confirm your password",
    "string.base": "Please confirm your password",
  }),
  githubUrl: Joi.string()
    .trim()
    .allow("")
    .max(200)
    .pattern(GITHUB_URL_REGEX)
    .messages({
      "string.pattern.base": "githubUrl must be a valid https://github.com/<username> URL",
      "string.base": "githubUrl must be a string",
    }),
});

const loginSchema = Joi.object({
  email: email(),
  password: Joi.string().max(128).required().messages({
    "any.required": "Password is required",
    "string.empty": "Password is required",
    "string.base": "Password is required",
    "string.max": "Password is too long",
  }),
});

const githubAuthSchema = Joi.object({
  githubUrl: Joi.string()
    .trim()
    .max(200)
    .required()
    .custom((value, helpers) => {
      const normalized = normalizeGithubProfileUrl(value);
      if (!normalized) {
        return helpers.error("any.invalid");
      }
      return normalized;
    })
    .messages({
      "any.required": "GitHub profile URL or username is required",
      "string.empty": "GitHub profile URL or username is required",
      "string.max": "GitHub URL must not exceed 200 characters",
      "any.invalid": "Enter a valid GitHub profile URL or username (e.g. https://github.com/username)",
    }),
  name: Joi.string().trim().min(3).max(60).messages({
    "string.min": "Name must be at least 3 characters long",
    "string.max": "Name must not exceed 60 characters",
    "string.empty": "Name must be at least 3 characters long",
    "string.base": "Name must be a string",
  }),
  email: Joi.string().trim().lowercase().email().max(254).messages({
    "string.email": "Please enter a valid email address",
    "string.max": "Email is too long",
    "string.base": "Please enter a valid email address",
  }),
});

const forgotPasswordSchema = Joi.object({
  email: email(),
});

// Accepts `passcode` (preferred) or `code`. Sending both is rejected as ambiguous.
const verifyPasscodeSchema = Joi.object({
  email: email(),
  passcode: passcode(),
}).rename("code", "passcode", { ignoreUndefined: true });

// Accepts `newPassword` (preferred) or `password`, and `passcode` or `code`.
// `rePassword` is optional, but if present it must match.
const resetPasswordSchema = Joi.object({
  email: email(),
  passcode: passcode(),
  newPassword: newPasswordRule("New password"),
  rePassword: Joi.string().valid(Joi.ref("newPassword")).messages({
    "any.only": "Passwords do not match",
    "string.empty": "Passwords do not match",
    "string.base": "Passwords do not match",
  }),
})
  .rename("code", "passcode", { ignoreUndefined: true })
  .rename("password", "newPassword", { ignoreUndefined: true });

module.exports = {
  registerSchema,
  loginSchema,
  githubAuthSchema,
  forgotPasswordSchema,
  verifyPasscodeSchema,
  resetPasswordSchema,
  normalizeGithubProfileUrl,
};