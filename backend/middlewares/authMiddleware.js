const jwt = require("jsonwebtoken");
const AppError = require("../utils/appError");
const config = require("../config/env");
const User = require("../model/userModel");

const unauthorized = (message) => new AppError(message, 401);

const readToken = (req) => {
  if (req.cookies?.token) return req.cookies.token;
  const header = req.headers.authorization;
  return header?.startsWith("Bearer ") ? header.split(" ")[1] : null;
};

const authMiddleware = async (req, _res, next) => {
  const token = readToken(req);
  if (!token) return next(unauthorized("Unauthorized: Please log in first"));

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwt.secret, { algorithms: ["HS256"] });
  } catch {
    return next(unauthorized("Unauthorized: Invalid or expired token"));
  }

  try {
    // Role and account state always come from the database, not from the token,
    // so a demoted or deleted user loses access immediately.
    const user = await User.findById(decoded.id).select("name email role passwordChangedAt");
    if (!user) return next(unauthorized("Unauthorized: Account no longer exists"));

    // A password reset invalidates every token issued before it.
    if (user.passwordChangedAt && Math.floor(user.passwordChangedAt.getTime() / 1000) > decoded.iat) {
      return next(unauthorized("Unauthorized: Please log in again"));
    }

    req.user = { id: user.id, name: user.name, email: user.email, role: user.role };
    return next();
  } catch (err) {
    // Malformed id in a (validly signed) token is a client problem; anything else is ours.
    if (err.name === "CastError") return next(unauthorized("Unauthorized: Invalid or expired token"));
    return next(err);
  }
};

module.exports = authMiddleware;
