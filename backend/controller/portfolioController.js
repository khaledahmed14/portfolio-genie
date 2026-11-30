const AppError = require("../utils/appError");
const sendResponse = require("../utils/sendResponse");
const {
  generatePortfolioCode,
  preparePortfolioDeployment,
} = require("../services/aiGeneratorService");

async function generatePortfolio(req, res, next) {
  try {
    const { intake, config, repositories } = req.body;

    if (!intake) {
      return next(new AppError("Developer intake data is required", 400));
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
    const { portfolioCode, repoName, intake } = req.body;

    if (!portfolioCode || !repoName) {
      return next(
        new AppError("portfolioCode and repoName are required", 400)
      );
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
