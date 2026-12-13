const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const validate = require("../middlewares/validateMiddleware");
const { generateLimiter } = require("../middlewares/rateLimiters");
const { createPortfolioSchema, updatePortfolioSchema } = require("../validators/portfolioValidator");
const controller = require("../controller/portfolioController");

const router = express.Router();

// Everything here is private: you must be logged in, and you only ever see your own portfolios.
// (The public, shareable page lives in routes/publicRoutes.js.)
router.use(authMiddleware);

router.post("/enrich-intake", generateLimiter, controller.enrichIntake);
router.post("/parse-cv", generateLimiter, controller.parseCv);
router.post("/", validate(createPortfolioSchema), controller.createPortfolio);
router.get("/", controller.listPortfolios);
router.get("/:id", controller.getPortfolio);
router.put("/:id", validate(updatePortfolioSchema), controller.updatePortfolio);
router.post("/:id/generate", generateLimiter, controller.generatePortfolio); // calls the paid AI API
router.post("/:id/publish", controller.publishPortfolio);
router.post("/:id/unpublish", controller.unpublishPortfolio);
router.delete("/:id", controller.deletePortfolio);

module.exports = router;