const jwt = require("jsonwebtoken");
const AppError = require("../utils/appError");
const authMiddleware = (req, res, next) => {
const token =
    req.cookies?.token ||
    (req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.split(" ")[1]
    : null);

if (!token) {
    return next(
    new AppError("Unauthorized: Please log in first", 401)
    );
}

try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
    id: decoded.id,
    email: decoded.email,
    role: decoded.role || "user",
    };

    next();
} catch (error) {
    return next(
    new AppError("Unauthorized: Invalid or expired token", 401)
    );
}
};

module.exports = authMiddleware;
