const Joi = require("joi");

const registerSchema = Joi.object({
  name: Joi.string().min(3).required().messages({
    "string.min": "Name must be at least 3 characters long",
    "any.required": "Name is required",
    "string.empty": "Name is required",
  }),

  email: Joi.string().email().required().messages({
    "string.email": "Please enter a valid email address",
    "any.required": "Email is required",
    "string.empty": "Email is required",
  }),

  password: Joi.string().min(8).max(30).required().messages({
    "string.min": "Password must be at least 8 characters long",
    "string.max": "Password must not exceed 30 characters",
    "any.required": "Password is required",
    "string.empty": "Password is required",
  }),

  rePassword: Joi.string().valid(Joi.ref("password")).required().messages({
    "any.only": "Passwords do not match",
    "any.required": "Please confirm your password",
    "string.empty": "Please confirm your password",
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

const verifyPasscodeSchema = Joi.object({
  email: Joi.string().email().required(),
  passcode: Joi.string().pattern(/^\d{6}$/).required().messages({
    "string.pattern.base": "Passcode must be exactly 6 digits",
    "any.required": "Passcode is required",
    "string.empty": "Passcode is required",
  }),
});

const resetPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
  passcode: Joi.string().pattern(/^\d{6}$/).required().messages({
    "string.pattern.base": "Passcode must be exactly 6 digits",
    "any.required": "Passcode is required",
    "string.empty": "Passcode is required",
  }),
  newPassword: Joi.string().min(8).max(30).required().messages({
    "string.min": "New password must be at least 8 characters long",
    "string.max": "New password must not exceed 30 characters",
    "any.required": "New password is required",
    "string.empty": "New password is required",
  }),
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  verifyPasscodeSchema,
  resetPasswordSchema,
};
