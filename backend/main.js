const path = require("path");
const fs = require("fs");
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const AppError = require("./utils/appError");
const sendResponse = require("./utils/sendResponse");

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 5000;
const LOG_FILE_PATH = path.join(__dirname, "logs.txt");

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new AppError("Not allowed by CORS policy", 403));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use((req, _res, next) => {
  const timestamp = new Date().toISOString();
  const logEntry = `[${timestamp}] ${req.method} ${req.originalUrl}\n`;

  fs.appendFile(LOG_FILE_PATH, logEntry, (err) => {
    if (err && process.env.NODE_ENV !== "production") {
      console.error("Failed to write to logs.txt:", err.message);
    }
  });

  next();
});

app.get("/api/v1/health", (_req, res) => {
  return sendResponse(res, 200, "PortfolioGenie API is running", {
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/v1/auth", (_req, _res, next) => {
  next(new AppError("Auth routes not yet mounted", 501));
});

app.use("/api/v1/users", (_req, _res, next) => {
  next(new AppError("User routes not yet mounted", 501));
});

app.use("/api/v1/portfolio", (_req, _res, next) => {
  next(new AppError("Portfolio routes not yet mounted", 501));
});

app.use((req, _res, next) => {
  next(new AppError(`Cannot find ${req.originalUrl} on this server`, 404));
});

app.use((err, _req, res, _next) => {
  const statusCode = err.statusCode || 500;
  const status = err.status || (statusCode >= 500 ? "error" : "fail");
  const message =
    err.isOperational || process.env.NODE_ENV !== "production"
      ? err.message
      : "Something went wrong on the server";

  if (statusCode >= 500) {
    console.error("[ERROR]", err);
  }

  return res.status(statusCode).json({
    status,
    message,
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack }),
  });
});

if (require.main === module && !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

module.exports = app;