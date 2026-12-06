const mongoose = require("mongoose");
const config = require("./env");

// Register every model so indexes (unique email, TTL) are built on connect.
require("../model/userModel");
require("../model/passwordResetModel");
require("../model/portfolioModel");

mongoose.set("strictQuery", true);

// Cache across calls so serverless hosts (Vercel) reuse one connection per instance.
const cache = global.__portfolioGenieMongo || (global.__portfolioGenieMongo = { promise: null });

async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(config.mongoUri, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
        bufferCommands: false,
      })
      .then(async (m) => {
        await Promise.all(Object.values(m.models).map((model) => model.init()));
        console.log("Connected with database");
        return m.connection;
      })
      .catch((err) => {
        cache.promise = null;
        throw err;
      });
  }
  return cache.promise;
}

async function disconnectDB() {
  cache.promise = null;
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };