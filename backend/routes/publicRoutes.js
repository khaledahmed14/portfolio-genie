const express = require("express");
const Portfolio = require("../model/portfolioModel");
const { buildDocument, PUBLIC_DOCUMENT_HEADERS } = require("../services/portfolioDocument");

const router = express.Router();

const SLUG = /^[a-z0-9-]{1,60}$/;

const LIVE_DOCUMENT_HEADERS = Object.freeze({
  ...PUBLIC_DOCUMENT_HEADERS,
  "Cache-Control": "public, max-age=10, must-revalidate",
});

const notFound = (res) =>
  res
    .status(404)
    .set({ ...PUBLIC_DOCUMENT_HEADERS, "Cache-Control": "no-store" })
    .send("<!DOCTYPE html><title>Not found</title><p>This portfolio does not exist or is no longer public.</p>");

// GET /p/:slug   no login. Serves the snapshot taken at the last publish.
router.get("/:slug", async (req, res, next) => {
  try {
    if (!SLUG.test(req.params.slug)) return notFound(res);

    const portfolio = await Portfolio.findOne({ slug: req.params.slug, status: "published" }).select("published");
    if (!portfolio || !portfolio.published || !portfolio.published.html) return notFound(res);

    const p = portfolio.published;
    return res.set(LIVE_DOCUMENT_HEADERS).send(
      buildDocument({
        title: p.title,
        html: p.html,
        css: p.css,
        js: p.js,
        primaryColor: p.primaryColor,
        secondaryColor: p.secondaryColor,
        backgroundColor: p.backgroundColor,
      })
    );
  } catch (err) {
    return next(err);
  }
});

module.exports = router;