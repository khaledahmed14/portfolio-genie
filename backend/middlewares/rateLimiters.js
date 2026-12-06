const { rateLimit } = require("express-rate-limit");
const AppError = require("../utils/appError");
const config = require("../config/env");

// NOTE: counters live in this process's memory. That is fine for a single server,
// but on serverless / multi-instance hosting each instance counts separately.
// Move to a shared store (Mongo or Redis) before relying on these in production.
const make = ({ windowMs, limit, skipSuccessfulRequests = false, keyGenerator }) =>
  rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests,
    ...(keyGenerator ? { keyGenerator } : {}),
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: () => config.isTest,
    handler: (_req, _res, next) =>
      next(new AppError("Too many requests. Please try again later.", 429)),
  });

const MINUTE = 60 * 1000;

module.exports = {
  // Only failed logins count towards the limit.
  loginLimiter: make({ windowMs: 15 * MINUTE, limit: 10, skipSuccessfulRequests: true }),
  registerLimiter: make({ windowMs: 60 * MINUTE, limit: 10 }),
  forgotPasswordLimiter: make({ windowMs: 60 * MINUTE, limit: 5 }),
  // verify-passcode and reset-password
  codeCheckLimiter: make({ windowMs: 15 * MINUTE, limit: 15 }),
  // Each generation is a paid AI call. Counted per logged-in user (used after authMiddleware).
  generateLimiter: make({ windowMs: 60 * MINUTE, limit: 10, keyGenerator: (req) => req.user.id }),
};
