const AppError = require("../utils/appError");

const authorize = (...allowedRoles) => {
return (req, res, next) => {
    if (
    !req.user?.role ||
    !allowedRoles.includes(req.user.role)
    ) {
    return next(
        new AppError(
        "Forbidden: You do not have permission to perform this action",
        403
        )
    );
    }

    next();
};
};

module.exports = authorize;
