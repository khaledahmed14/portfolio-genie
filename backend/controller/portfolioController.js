const AppError = require("../utils/appError");
const sendResponse = require("../utils/sendResponse");
const {
  generatePortfolioCode,
  preparePortfolioDeployment,
} = require("../services/aiGeneratorService");

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

async function generatePortfolio(req, res, next) {
  try {
    const { intake, config, repositories } = req.body || {};

    if (!intake) {
      return next(new AppError("Developer intake data is required", 400));
    }

    if (!isObject(intake) || !intake.name || !intake.title) {
      return next(new AppError("intake.name and intake.title are required", 400));
    }

    const lists = [intake.skills, repositories, config && config.sections];
    if (lists.some((list) => list && !Array.isArray(list))) {
      return next(new AppError("skills, repositories and sections must be arrays", 400));
    }

    const objects = [...(repositories || []), ...((config && config.sections) || [])];
    if (!objects.every(isObject)) {
      return next(new AppError("Each repository and section must be an object", 400));
    }

    const result = await generatePortfolioCode({
      intake,
      config: config || {},
      repositories: repositories || [],
    });

    return sendResponse(res, 200, "Portfolio generated successfully", result);
  } catch (err) {
    return next(err);
  }
}

async function deployPortfolio(req, res, next) {
  try {
    const { portfolioCode, repoName, intake } = req.body || {};

    if (!portfolioCode || !repoName) {
      return next(
        new AppError("portfolioCode and repoName are required", 400)
      );
    }

    const isValidCode =
      isObject(portfolioCode) &&
      ["html", "css", "js"].every((key) => typeof portfolioCode[key] === "string");
    if (!isValidCode) {
      return next(new AppError("portfolioCode must include html, css and js strings", 400));
    }

    const deploymentInfo = preparePortfolioDeployment({
      portfolioCode,
      repoName,
      intake,
    });

    return sendResponse(res, 200, "Deployment package prepared", deploymentInfo);
  } catch (err) {
    return next(err);
  }
}

module.exports = { generatePortfolio, deployPortfolio };