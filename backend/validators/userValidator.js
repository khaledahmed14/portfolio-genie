const Joi = require("joi");

const GITHUB_URL_REGEX =
  /^https?:\/\/(www\.)?github\.com\/[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(\/[\w.-]+)?\/?$/i;

// `profileUrl` is accepted as an alias of `githubUrl`.
const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(3).max(60).messages({
    "string.min": "Name must be at least 3 characters long",
    "string.max": "Name must not exceed 60 characters",
    "string.empty": "Name must be at least 3 characters long",
    "string.base": "Name must be a string",
  }),
  githubUrl: Joi.string().trim().allow("").max(200).pattern(GITHUB_URL_REGEX).messages({
    "string.pattern.base": "githubUrl must be a valid https://github.com/<username> URL",
    "string.base": "githubUrl must be a string",
  }),
})
  .rename("profileUrl", "githubUrl", { ignoreUndefined: true })
  .min(1)
  .messages({ "object.min": "Provide at least one field to update (name or githubUrl)" });

module.exports = { updateProfileSchema };
