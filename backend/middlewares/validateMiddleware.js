const AppError = require("../utils/appError");

// Validates req.body. Unknown keys are stripped, so a client can never inject
// fields such as `role`. Express 5 leaves req.body undefined when no body is
// sent, so we validate `{}` in that case instead of crashing later.
const validate = (schema) => (req, _res, next) => {
  const { error, value } = schema.validate(req.body ?? {}, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const message = error.details.map((detail) => detail.message).join(". ");
    return next(new AppError(message, 400));
  }

  req.body = value;
  return next();
};

module.exports = validate;
