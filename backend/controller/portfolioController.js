const crypto = require("crypto");
const AppError = require("../utils/appError");
const sendResponse = require("../utils/sendResponse");
const Portfolio = require("../model/portfolioModel");
const {
  generatePortfolioCode,
  enrichIntakeWithAi,
  extractCvDataWithAi,
} = require("../services/aiGeneratorService");
const { withConfigDefaults } = require("../services/portfolioDefaults");
const { toClient } = require("../services/portfolioPresenter");

const MAX_PORTFOLIOS_PER_USER = 10;
const STALE_GENERATION_MS = 2 * 60 * 1000;

// Always scoped to the logged-in user. Someone else's id looks exactly like a missing one.
async function findOwned(req) {
  const portfolio = await Portfolio.findOne({ _id: req.params.id, userId: req.user.id });
  if (!portfolio) throw new AppError("Portfolio not found", 404);
  return portfolio;
}

const makeSlug = (name) => {
  const base =
    String(name || "")
      .normalize("NFKD")
      .replace(/[^\u0020-\u007E]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 30) || "portfolio";
  return `${base}-${crypto.randomBytes(3).toString("hex")}`;
};

function isGenerationStale(generation) {
  if (!generation || generation.status !== "generating") return false;
  const startedMs = generation.startedAt ? new Date(generation.startedAt).getTime() : 0;
  if (!Number.isFinite(startedMs) || startedMs <= 0) return true;
  return Date.now() - startedMs > STALE_GENERATION_MS;
}

async function runGenerationInBackground({ portfolioId, userId, snapshot, startedAt }) {
  try {
    const result = await generatePortfolioCode(snapshot);
    const doc = await Portfolio.findOne({ _id: portfolioId, userId });
    if (!doc) return;

    doc.generated = {
      html: result.html,
      css: result.css,
      js: result.js,
      summary: result.summary,
      isFallback: result.isFallback,
      usesThemeColors: result.usesThemeColors,
      generatedAt: new Date(),
    };
    if (doc.status === "draft") doc.status = "generated";
    doc.generation = {
      status: "completed",
      error: "",
      startedAt,
      finishedAt: new Date(),
    };
    await doc.save();
  } catch (err) {
    console.error("[generatePortfolio background error]:", err);
    try {
      const doc = await Portfolio.findOne({ _id: portfolioId, userId });
      if (!doc) return;
      doc.generation = {
        status: "failed",
        error: err?.message || "Failed to generate portfolio",
        startedAt,
        finishedAt: new Date(),
      };
      await doc.save();
    } catch (saveErr) {
      console.error("[generatePortfolio status save error]:", saveErr);
    }
  }
}

// POST /portfolio/enrich-intake
async function enrichIntake(req, res, next) {
  try {
    const { name, title, skills, repositories } = req.body || {};
    const safeSkills = Array.isArray(skills)
      ? skills.filter((s) => typeof s === "string").map((s) => s.trim()).filter(Boolean).slice(0, 20)
      : [];
    const safeRepos = Array.isArray(repositories)
      ? repositories.slice(0, 12).map((r) => ({
          name: String(r?.name || "").trim().slice(0, 100),
          language: String(r?.language || "Unknown").trim().slice(0, 40),
          stars: Number(r?.stars) || 0,
          url: String(r?.url || "").trim().slice(0, 300),
          description: String(r?.description || "").trim().slice(0, 300),
        }))
      : [];

    const enriched = await enrichIntakeWithAi({
      name: String(name || "").trim().slice(0, 80),
      title: String(title || "").trim().slice(0, 120),
      skills: safeSkills,
      repositories: safeRepos,
    });

    return sendResponse(res, 200, "Intake enriched", enriched);
  } catch (err) {
    return next(err);
  }
}

// POST /portfolio/parse-cv
async function parseCv(req, res, next) {
  try {
    const { fileBase64 } = req.body || {};
    if (typeof fileBase64 !== "string" || !fileBase64.trim()) {
      return next(new AppError("Please upload a valid PDF CV file", 400));
    }

    const normalizedBase64 = fileBase64.includes(",")
      ? fileBase64.split(",").pop()
      : fileBase64;

    if (normalizedBase64.length > 7_000_000) {
      return next(new AppError("CV PDF file size must be 5 MB or smaller", 400));
    }

    const parsed = await extractCvDataWithAi({ fileBase64: normalizedBase64 });
    return sendResponse(res, 200, "CV parsed successfully", parsed);
  } catch (err) {
    return next(err);
  }
}

// POST /portfolio   body: { title?, intake, config?, repositories? }
async function createPortfolio(req, res, next) {
  try {
    const count = await Portfolio.countDocuments({ userId: req.user.id });
    if (count >= MAX_PORTFOLIOS_PER_USER) {
      return next(new AppError(`You can have at most ${MAX_PORTFOLIOS_PER_USER} portfolios`, 409));
    }

    const { title, intake, config, repositories } = req.body;
    const portfolio = await Portfolio.create({
      userId: req.user.id,
      title: title || intake.name || "",
      intake,
      config: withConfigDefaults(config),
      repositories: repositories || [],
    });

    return sendResponse(res, 201, "Portfolio created", { portfolio: toClient(portfolio) });
  } catch (err) {
    return next(err);
  }
}

// GET /portfolio
async function listPortfolios(req, res, next) {
  try {
    const items = await Portfolio.find({ userId: req.user.id }).sort({ updatedAt: -1 });
    return sendResponse(res, 200, "Portfolios fetched", { portfolios: items.map((p) => toClient(p)) });
  } catch (err) {
    return next(err);
  }
}

// GET /portfolio/:id
async function getPortfolio(req, res, next) {
  try {
    const portfolio = await findOwned(req);
    return sendResponse(res, 200, "Portfolio fetched", {
      portfolio: toClient(portfolio, { withDocument: true }),
    });
  } catch (err) {
    return next(err);
  }
}

// PUT /portfolio/:id   body: any of { title, intake, config, repositories }
// Editing never touches the live site: only publish does.
async function updatePortfolio(req, res, next) {
  try {
    const portfolio = await findOwned(req);
    const { title, intake, config, repositories } = req.body;

    if (title !== undefined) portfolio.title = title;
    if (intake !== undefined) portfolio.intake = intake;
    if (config !== undefined) portfolio.config = withConfigDefaults(config);
    if (repositories !== undefined) portfolio.repositories = repositories;
    portfolio.markModified("intake");
    portfolio.markModified("config");
    portfolio.markModified("repositories");
    await portfolio.save();

    return sendResponse(res, 200, "Portfolio updated", {
      portfolio: toClient(portfolio, { withDocument: true }),
    });
  } catch (err) {
    return next(err);
  }
}

// POST /portfolio/:id/generate
async function generatePortfolio(req, res, next) {
  try {
    const portfolio = await findOwned(req);
    const intake = portfolio.intake || {};

    if (!String(intake.name || "").trim() || !String(intake.title || "").trim()) {
      return next(new AppError("Add your name and job title in the Intake step before generating", 400));
    }

    if (
      portfolio.generation &&
      portfolio.generation.status === "generating" &&
      !isGenerationStale(portfolio.generation)
    ) {
      return sendResponse(res, 202, "Portfolio generation is already in progress", {
        portfolio: toClient(portfolio, { withDocument: true }),
      });
    }

    const startedAt = new Date();
    portfolio.generation = {
      status: "generating",
      error: "",
      startedAt,
      finishedAt: null,
    };
    await portfolio.save();

    const snapshot = {
      intake: { ...intake },
      config: portfolio.config,
      repositories: portfolio.repositories,
    };

    setImmediate(() => {
      void runGenerationInBackground({
        portfolioId: String(portfolio._id),
        userId: String(req.user.id),
        snapshot,
        startedAt,
      });
    });

    return sendResponse(res, 202, "Portfolio generation started", {
      portfolio: toClient(portfolio, { withDocument: true }),
    });
  } catch (err) {
    return next(err);
  }
}

// POST /portfolio/:id/publish   (first publish AND every re-deploy)
async function publishPortfolio(req, res, next) {
  try {
    const portfolio = await findOwned(req);
    const g = portfolio.generated;

    if (!g || !g.html || !g.generatedAt) {
      return next(new AppError("Generate your portfolio before deploying it", 409));
    }

    const cfg = withConfigDefaults(portfolio.config);
    portfolio.published = {
      title: (portfolio.intake && portfolio.intake.name) || portfolio.title || "Portfolio",
      html: g.html,
      css: g.css,
      js: g.js,
      primaryColor: cfg.primaryColor,
      secondaryColor: cfg.secondaryColor,
      backgroundColor: cfg.backgroundColor,
      publishedAt: new Date(),
    };
    portfolio.status = "published";

    // The slug is assigned once and kept, so every re-deploy keeps the same link.
    // On the rare collision, try again with a new random suffix.
    for (let attempt = 0; ; attempt += 1) {
      if (!portfolio.slug) portfolio.slug = makeSlug(portfolio.intake && portfolio.intake.name);
      try {
        await portfolio.save();
        break;
      } catch (err) {
        if (err.code === 11000 && attempt < 4) {
          portfolio.slug = undefined;
          continue;
        }
        throw err;
      }
    }

    return sendResponse(res, 200, "Portfolio deployed", { portfolio: toClient(portfolio) });
  } catch (err) {
    return next(err);
  }
}

// POST /portfolio/:id/unpublish  (idempotent; the slug is kept for a later re-deploy)
async function unpublishPortfolio(req, res, next) {
  try {
    const portfolio = await findOwned(req);

    portfolio.status = portfolio.generated && portfolio.generated.generatedAt ? "generated" : "draft";
    portfolio.published = {};
    await portfolio.save();

    return sendResponse(res, 200, "Portfolio is no longer public", { portfolio: toClient(portfolio) });
  } catch (err) {
    return next(err);
  }
}

// DELETE /portfolio/:id
async function deletePortfolio(req, res, next) {
  try {
    const portfolio = await findOwned(req);
    await portfolio.deleteOne();
    return sendResponse(res, 200, "Portfolio deleted");
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  enrichIntake,
  parseCv,
  createPortfolio,
  listPortfolios,
  getPortfolio,
  updatePortfolio,
  generatePortfolio,
  publishPortfolio,
  unpublishPortfolio,
  deletePortfolio,
};