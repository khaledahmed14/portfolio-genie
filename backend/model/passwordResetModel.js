const mongoose = require("mongoose");

// One active reset code per user. Replaces the old in-memory `resetCodes` Map.
const passwordResetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    // HMAC of the code, never the code itself.
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    // TTL index: MongoDB deletes the document after this date (checked every ~60s).
    // Code also checks expiresAt explicitly, so expiry never depends on the TTL sweep.
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

module.exports =
  mongoose.models.PasswordReset || mongoose.model("PasswordReset", passwordResetSchema);
