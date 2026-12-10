const Joi = require("joi");

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const GITHUB_REPO_URL = /^https:\/\/github\.com\/[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)?\/?$/;
const SAFE_AVATAR =
  /^(?:https:\/\/[^\s"'<>]+|data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+)$/i;

const text = (max) => Joi.string().trim().allow("").max(max);

const avatar = Joi.string()
  .trim()
  .allow("")
  .max(750000)
  .pattern(SAFE_AVATAR)
  .messages({
    "string.pattern.base": "avatarUrl must be an https:// image URL or a valid image data URL",
    "string.max": "avatarUrl image size is too large",
  });

const color = (label) =>
  Joi.string()
    .pattern(HEX_COLOR)
    .messages({
      "string.pattern.base": `${label} must be a hex color like #F59E0B`,
      "string.base": `${label} must be a hex color like #F59E0B`,
    });

const experienceItem = Joi.object({
  id: text(80),
  role: text(120),
  company: text(120),
  period: text(80),
  description: text(800),
  tags: Joi.array().items(Joi.string().trim().min(1).max(40)).max(12),
});

// Field names match the frontend's IntakeData exactly.
const intake = Joi.object({
  profileUrl: text(200),
  avatarUrl: avatar,
  name: text(80),
  title: text(120),
  bio: text(1000),
  skills: Joi.array().items(Joi.string().trim().min(1).max(40)).max(30),
  experiences: Joi.array().items(experienceItem).max(20),
  email: text(254),
  linkedin: text(200),
  twitter: text(200),
  website: text(200),
});

// Field names match the frontend's PortfolioConfig exactly.
const config = Joi.object({
  sections: Joi.array()
    .items(
      Joi.object({
        id: Joi.number().integer().min(1).max(100).required(),
        title: Joi.string().trim().min(1).max(60).required(),
        enabled: Joi.boolean().required(),
      })
    )
    .max(20),
  projectCount: Joi.number().integer().min(1).max(12),
  toggles: Joi.object({
    showStars: Joi.boolean(),
    showBadges: Joi.boolean(),
    showContactForm: Joi.boolean(),
    darkByDefault: Joi.boolean(),
  }),
  primaryColor: color("primaryColor"),
  secondaryColor: color("secondaryColor"),
  backgroundColor: color("backgroundColor"),
});

const repositories = Joi.array()
  .items(
    Joi.object({
      name: Joi.string().trim().min(1).max(100).required(),
      language: text(40),
      stars: Joi.number().integer().min(0).max(10000000),
      url: Joi.string().trim().allow("").max(300).pattern(GITHUB_REPO_URL).messages({
        "string.pattern.base": "Repository url must be a https://github.com/... link",
      }),
      description: text(300),
    })
  )
  .max(12);

const createPortfolioSchema = Joi.object({
  title: text(120),
  intake: intake.required().messages({ "any.required": "intake is required" }),
  config,
  repositories,
});

const updatePortfolioSchema = Joi.object({
  title: text(120),
  intake,
  config,
  repositories,
})
  .min(1)
  .messages({ "object.min": "Provide at least one of: title, intake, config, repositories" });

module.exports = { createPortfolioSchema, updatePortfolioSchema, HEX_COLOR };