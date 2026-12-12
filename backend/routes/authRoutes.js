const express = require("express");
const authController = require("../controller/authController");
const validate = require("../middlewares/validateMiddleware");
const {
  loginLimiter,
  registerLimiter,
  forgotPasswordLimiter,
  codeCheckLimiter,
} = require("../middlewares/rateLimiters");
const {
  registerSchema,
  loginSchema,
  githubAuthSchema,
  forgotPasswordSchema,
  verifyPasscodeSchema,
  resetPasswordSchema,
} = require("../validators/authValidator");

const router = express.Router();

router.post("/register", registerLimiter, validate(registerSchema), authController.register);
router.post("/login", loginLimiter, validate(loginSchema), authController.login);
router.post("/github", loginLimiter, validate(githubAuthSchema), authController.githubAuth);
router.post("/logout", authController.logout);
router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);
router.post(
  "/verify-passcode",
  codeCheckLimiter,
  validate(verifyPasscodeSchema),
  authController.verifyPasscode
);
router.post(
  "/reset-password",
  codeCheckLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
);

module.exports = router;