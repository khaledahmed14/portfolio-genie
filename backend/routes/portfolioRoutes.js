const express = require("express");
const AppError = require("../utils/appError");
const importedAuth = require("../middlewares/authMiddleware");
const {
  generatePortfolio,
  deployPortfolio,
} = require("../controller/portfolioController");

const authMiddleware =
  typeof importedAuth === "function"
    ? importedAuth
    : (req, res, next) =>
        process.env.NODE_ENV === "development"
          ? next()
          : next(new AppError("Auth middleware is not ready", 501));

const router = express.Router();

router.post("/generate", authMiddleware, generatePortfolio);
router.post("/deploy", authMiddleware, deployPortfolio);

module.exports = router;