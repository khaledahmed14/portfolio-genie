const crypto = require("crypto");
const config = require("../config/env");
const PasswordReset = require("../model/passwordResetModel");

const generateCode = () => String(crypto.randomInt(100000, 1000000));

// Keyed hash, bound to the user id. The raw code is never stored.
const hashCode = (userId, code) =>
  crypto.createHmac("sha256", config.jwt.secret).update(`reset:${userId}:${code}`).digest("hex");

const hashesMatch = (userId, code, storedHash) => {
  const a = Buffer.from(hashCode(userId, code), "hex");
  const b = Buffer.from(String(storedHash), "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

/**
 * Create (or replace) the user's reset code.
 * Returns the plain code to e-mail, or null if a code was sent too recently.
 */
async function issueCode(user) {
  const existing = await PasswordReset.findOne({ userId: user._id }).select("createdAt");
  if (existing && Date.now() - existing.createdAt.getTime() < config.reset.resendCooldownMs) {
    return null;
  }

  const code = generateCode();
  const now = Date.now();
  await PasswordReset.findOneAndUpdate(
    { userId: user._id },
    {
      $set: {
        codeHash: hashCode(user.id, code),
        attempts: 0,
        expiresAt: new Date(now + config.reset.ttlMs),
        createdAt: new Date(now),
      },
    },
    { upsert: true, setDefaultsOnInsert: true }
  );
  return code;
}

/**
 * Atomically spend one attempt. The filter guarantees that, even with parallel
 * requests, at most `maxAttempts` guesses are ever evaluated per code.
 */
const spendAttempt = (user) =>
  PasswordReset.findOneAndUpdate(
    {
      userId: user._id,
      expiresAt: { $gt: new Date() },
      attempts: { $lt: config.reset.maxAttempts },
    },
    { $inc: { attempts: 1 } },
    { returnDocument: "after" }
  );

/** Check a code WITHOUT using it up (used by verify-passcode). Wrong guesses cost an attempt. */
async function verifyCode(user, code) {
  const record = await spendAttempt(user);
  if (!record || !hashesMatch(user.id, code, record.codeHash)) return false;
  await PasswordReset.updateOne({ _id: record._id }, { $inc: { attempts: -1 } }); // refund
  return true;
}

/** Check a code and burn it (used by reset-password). Single use, even under concurrency. */
async function redeemCode(user, code) {
  const record = await spendAttempt(user);
  if (!record || !hashesMatch(user.id, code, record.codeHash)) return false;
  const { deletedCount } = await PasswordReset.deleteOne({ _id: record._id });
  return deletedCount === 1;
}

const discardCode = (user) => PasswordReset.deleteOne({ userId: user._id });

module.exports = { issueCode, verifyCode, redeemCode, discardCode };
