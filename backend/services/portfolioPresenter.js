const config = require("../config/env");
const { withConfigDefaults } = require("./portfolioDefaults");
const { buildDocument } = require("./portfolioDocument");

const publicUrl = (slug) => `${config.publicBaseUrl}/p/${slug}`;

/**
 * The only shape the API returns for a portfolio.
 * `document` (a complete HTML page) is included only when asked for, because it is large.
 */
function toClient(portfolio, { withDocument = false } = {}) {
  const p = typeof portfolio.toObject === "function" ? portfolio.toObject() : portfolio;
  const cfg = withConfigDefaults(p.config);
  const g = p.generated || {};
  const pub = p.published || {};
  const gen = p.generation || {};

  const hasGenerated = Boolean(g.generatedAt && g.html);
  const isPublished = p.status === "published" && Boolean(pub.html);
  const unpublishedChanges =
    isPublished && hasGenerated && new Date(g.generatedAt).getTime() > new Date(pub.publishedAt).getTime();

  return {
    id: String(p._id),
    title: p.title || "",
    status: p.status,
    generation: {
      status: gen.status || (hasGenerated ? "completed" : "idle"),
      error: gen.error || "",
      startedAt: gen.startedAt || null,
      finishedAt: gen.finishedAt || null,
    },
    intake: p.intake || {},
    config: cfg,
    repositories: p.repositories || [],
    generated: hasGenerated
      ? {
          generatedAt: g.generatedAt,
          summary: g.summary || "",
          isFallback: Boolean(g.isFallback),
          usesThemeColors: Boolean(g.usesThemeColors),
        }
      : null,
    ...(withDocument && hasGenerated
      ? {
          document: buildDocument({
            title: (p.intake && p.intake.name) || p.title,
            html: g.html,
            css: g.css,
            js: g.js,
            primaryColor: cfg.primaryColor,
            secondaryColor: cfg.secondaryColor,
            backgroundColor: cfg.backgroundColor,
          }),
        }
      : {}),
    slug: p.slug || null,
    isPublished,
    liveUrl: isPublished && p.slug ? publicUrl(p.slug) : null,
    publishedAt: isPublished ? pub.publishedAt : null,
    hasUnpublishedChanges: Boolean(unpublishedChanges),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

module.exports = { toClient, publicUrl };