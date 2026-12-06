const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const config = require("../config/env");
const AppError = require("../utils/appError");
const sendResponse = require("../utils/sendResponse");
const sendEmail = require("../services/sendEmail");
const { resetPasswordTemplate, resetPasswordText } = require("../templates/emailTemplates");
const { issueCode, verifyCode, redeemCode, discardCode } = require("../services/resetCodeService");
const User = require("../model/userModel");

// Request bodies are validated by Joi (see validators/authValidator.js and
// routes/authRoutes.js) before these handlers run: emails arrive trimmed and
// lowercased, and aliases (code, password) are already mapped to passcode/newPassword.

const cookieOptions = {
  httpOnly: true,
  secure: config.isProd,
  sameSite: config.cookie.sameSite,
};

// Compared against when the email is unknown, so login takes the same time either way.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", config.bcryptRounds);

const INVALID_CODE = "Invalid or expired code";

const signToken = (user) =>
  jwt.sign({ id: user.id }, config.jwt.secret, {
    algorithm: "HS256",
    expiresIn: config.jwt.expiresIn,
  });

// The token travels ONLY in the HttpOnly cookie, never in the JSON body.
const startSession = (res, user, statusCode, message) => {
  const token = signToken(user);
  const { exp } = jwt.decode(token);
  res.cookie("token", token, { ...cookieOptions, expires: new Date(exp * 1000) });
  return sendResponse(res, statusCode, message, { user });
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const passwordHash = await bcrypt.hash(password, config.bcryptRounds);

    let user;
    try {
      user = await User.create({ name, email, passwordHash });
    } catch (err) {
      // Unique index on email: also covers two simultaneous sign-ups.
      if (err.code === 11000) return next(new AppError("Email is already registered", 409));
      throw err;
    }

    return startSession(res, user, 201, "Account created successfully");
  } catch (err) {
    return next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+passwordHash");
    const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

    if (!user || !passwordOk) {
      return next(new AppError("Invalid email or password", 401));
    }

    await User.updateOne({ _id: user._id }, { lastLoginAt: new Date() });

    return startSession(res, user, 200, "Logged in successfully");
  } catch (err) {
    return next(err);
  }
};

exports.logout = (_req, res, next) => {
  try {
    res.clearCookie("token", cookieOptions);
    return sendResponse(res, 200, "Logged out successfully");
  } catch (err) {
    return next(err);
  }
};

// Always answers 200 with the same message, so the endpoint can't be used to find
// out which emails are registered. A code is only generated and e-mailed when the
// account exists (no mail is ever sent to arbitrary addresses).
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (user) {
      const code = await issueCode(user); // null while the resend cooldown is active
      if (code) {
        try {
          await sendEmail({
            to: user.email,
            subject: "Password Reset Code",
            html: resetPasswordTemplate(code, user.name),
            text: resetPasswordText(code),
          });
        } catch (mailError) {
          console.error("[forgotPassword] could not send reset email:", mailError.message);
          await discardCode(user); // let the user retry immediately
        }
      }
    }

    return sendResponse(
      res,
      200,
      "If an account exists for that email, a verification code has been sent"
    );
  } catch (err) {
    return next(err);
  }
};

// Lets the UI confirm the code before showing the "new password" screen.
// It does not use the code up: reset-password checks the code again.
exports.verifyPasscode = async (req, res, next) => {
  try {
    const { email, passcode } = req.body;
    const user = await User.findOne({ email });

    if (!user || !(await verifyCode(user, passcode))) {
      return next(new AppError(INVALID_CODE, 400));
    }

    return sendResponse(res, 200, "Passcode verified successfully");
  } catch (err) {
    return next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { email, passcode, newPassword } = req.body;
    const user = await User.findOne({ email });

    // The code must be presented again here and is burned on success.
    if (!user || !(await redeemCode(user, passcode))) {
      return next(new AppError(INVALID_CODE, 400));
    }

    const passwordHash = await bcrypt.hash(newPassword, config.bcryptRounds);
    await User.updateOne({ _id: user._id }, { passwordHash, passwordChangedAt: new Date() });

    return sendResponse(res, 200, "Password reset successfully");
  } catch (err) {
    return next(err);
  }
};
