const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const {
  generatePortfolio,
  deployPortfolio,
} = require("../controller/portfolioController");

const router = express.Router();

router.post("/generate", authMiddleware, generatePortfolio);
router.post("/deploy", authMiddleware, deployPortfolio);

module.exports = router;
