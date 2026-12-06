const mongoose = require("mongoose");

const portfolioSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, trim: true, maxlength: 120, default: "" },

    // What the user submitted. Kept so a portfolio can be edited and regenerated.
    intake: { type: mongoose.Schema.Types.Mixed, default: {} },
    // sections, projectCount, toggles, primaryColor, secondaryColor, backgroundColor
    config: { type: mongoose.Schema.Types.Mixed, default: {} },
    repositories: { type: [mongoose.Schema.Types.Mixed], default: [] },

    status: {
      type: String,
      enum: ["draft", "generated", "published"],
      default: "draft",
    },

    // Background job tracking so long AI generation does not hit HTTP proxy timeouts.
    generation: {
      status: {
        type: String,
        enum: ["idle", "generating", "completed", "failed"],
        default: "idle",
      },
      error: { type: String, default: "" },
      startedAt: { type: Date, default: null },
      finishedAt: { type: Date, default: null },
    },

    // Latest generation. Editing/regenerating never changes the live site by itself.
    generated: {
      html: { type: String, default: "" },
      css: { type: String, default: "" },
      js: { type: String, default: "" },
      summary: { type: String, default: "" },
      isFallback: { type: Boolean, default: false },
      usesThemeColors: { type: Boolean, default: false },
      generatedAt: { type: Date, default: null },
    },

    // Snapshot copied from `generated` on publish. This is what /p/<slug> serves.
    published: {
      title: { type: String, default: "" },
      html: { type: String, default: "" },
      css: { type: String, default: "" },
      js: { type: String, default: "" },
      primaryColor: { type: String, default: "" },
      secondaryColor: { type: String, default: "" },
      backgroundColor: { type: String, default: "" },
      publishedAt: { type: Date, default: null },
    },

    // Assigned on first publish and kept after unpublish, so re-publishing
    // gives the same link. Public URL: <PUBLIC_BASE_URL>/p/<slug>
    slug: { type: String, lowercase: true, trim: true, unique: true, sparse: true, default: undefined },
  },
  { timestamps: true, versionKey: false }
);

portfolioSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.models.Portfolio || mongoose.model("Portfolio", portfolioSchema);