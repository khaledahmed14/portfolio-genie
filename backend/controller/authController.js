const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const AppError = require("../utils/appError");
const sendResponse = require("../utils/sendResponse");
const sendEmail = require("../services/sendEmail");
const { resetPasswordTemplate } = require("../templates/emailTemplates");

const users = [];
const resetCodes = new Map();

const isProd = process.env.NODE_ENV === "production";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const normalizeEmail = (email) =>
  String(email || "")
    .toLowerCase()
    .trim();

const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
};

const toSafeUser = (user) => {
  const { password, ...safeUser } = user;
  return safeUser;
};

exports.register = async (req, res, next) => {
  try {
    const { name, password } = req.body;
    const email = normalizeEmail(req.body.email);

    if (!name || !email || !password) {
      return next(new AppError("name, email and password are required", 400));
    }

    if (users.find((u) => u.email === email)) {
      return next(new AppError("Email is already registered", 409));
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = {
      id: String(users.length + 1),
      name,
      email,
      password: hashedPassword,
      role: "user",
    };
    users.push(user);

    sendResponse(res, 201, "Account created successfully", toSafeUser(user));
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { password } = req.body;
    const email = normalizeEmail(req.body.email);

    const user = users.find((u) => u.email === email);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return next(new AppError("Invalid email or password", 401));
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || "dev_secret_key",
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
    );

    res.cookie("token", token, { ...cookieOptions, maxAge: SEVEN_DAYS_MS });

    sendResponse(res, 200, "Logged in successfully", {
      user: toSafeUser(user),
      token,
    });
  } catch (err) {
    next(err);
  }
};
exports.logout = (req, res, next) => {
  try {
    res.clearCookie("token", cookieOptions);
    sendResponse(res, 200, "Logged out successfully");
  } catch (err) {
    next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    if (!email) return next(new AppError("Email is required", 400));

    const code = String(Math.floor(100000 + Math.random() * 900000));

    resetCodes.set(email, {
      code,
      expiresAt: Date.now() + 10 * 60 * 1000,
      verified: false,
    });

    const user = users.find((u) => u.email === email);

    await sendEmail({
      to: email,
      subject: "Password Reset Code",
      html: resetPasswordTemplate(code, user ? user.name : ""),
    });

    sendResponse(res, 200, "Verification code sent to email");
  } catch (err) {
    next(err);
  }
};

exports.verifyPasscode = (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const passcode = req.body.passcode || req.body.code;

    if (!email || !passcode) {
      return next(new AppError("Email and passcode are required", 400));
    }

    const record = resetCodes.get(email);

    if (
      !record ||
      record.code !== String(passcode) ||
      Date.now() > record.expiresAt
    ) {
      return next(new AppError("Invalid or expired code", 400));
    }

    record.verified = true;
    sendResponse(res, 200, "Passcode verified successfully");
  } catch (err) {
    next(err);
  }
};
exports.resetPassword = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const newPassword = req.body.newPassword || req.body.password;
    const { rePassword } = req.body;

    if (!email || !newPassword) {
      return next(new AppError("Email and newPassword are required", 400));
    }

    if (rePassword !== undefined && newPassword !== rePassword) {
      return next(new AppError("Passwords do not match", 400));
    }

    const record = resetCodes.get(email);
    if (!record || record.verified !== true || Date.now() > record.expiresAt) {
      return next(new AppError("Passcode not verified or expired", 400));
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const user = users.find((u) => u.email === email);
    if (user) user.password = hashedPassword;

    resetCodes.delete(email);

    sendResponse(res, 200, "Password reset successfully");
  } catch (err) {
    next(err);
  }
};
