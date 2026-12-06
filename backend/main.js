// Must stay the FIRST require: it loads backend/.env and validates the configuration
// before any other module reads settings.
const config = require("./config/env");

const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");

const AppError = require("./utils/appError");
const sendResponse = require("./utils/sendResponse");
const { connectDB } = require("./config/db");
const Portfolio = require("./model/portfolioModel");
const { buildDocument, PUBLIC_DOCUMENT_HEADERS } = require("./services/portfolioDocument");
const authRoutes = require("./routes/authRoutes");
const portfolioRoutes = require("./routes/portfolioRoutes");
const userRoutes = require("./routes/userRoutes");

import("undici")
  .then(({ Agent, setGlobalDispatcher }) => {
    setGlobalDispatcher(
      new Agent({
        headersTimeout: 600_000,
        bodyTimeout: 600_000,
      })
    );
  })
  .catch(() => {
    // Fallback if undici module is not exposed in this runtime environment
  });

const app = express();
const LOG_FILE_PATH = path.join(__dirname, "logs.txt");

// Needed behind a reverse proxy / hosting platform so req.ip (rate limits) is the real client.
app.set("trust proxy", config.trustProxy);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || config.clientOrigins.includes(origin)) {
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
    if (err && !config.isProd) {
      console.error("Failed to write to logs.txt:", err.message);
    }
  });

  next();
});

app.get("/api/v1/health", (_req, res) => {
  return sendResponse(res, 200, "PortfolioGenie API is running", {
    environment: config.env,
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});

// Every route below needs the database. Connection is cached, so this is cheap
// after the first request (and it is what makes serverless hosting work).
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("[db] connection failed:", err.message);
    next(new AppError("Service temporarily unavailable", 503));
  }
});

// Public published portfolio route: /p/:slug
app.get("/p/:slug", async (req, res, next) => {
  try {
    const slug = String(req.params.slug || "").trim();
    const portfolio = await Portfolio.findOne({ slug, status: "published" });
    if (!portfolio || !portfolio.published || !portfolio.published.html) {
      return next(new AppError("Published portfolio not found", 404));
    }

    const doc = buildDocument({
      title: portfolio.published.title || portfolio.title || "Portfolio",
      html: portfolio.published.html,
      css: portfolio.published.css,
      js: portfolio.published.js,
      primaryColor: portfolio.published.primaryColor,
      secondaryColor: portfolio.published.secondaryColor,
      backgroundColor: portfolio.published.backgroundColor,
    });

    res.set(PUBLIC_DOCUMENT_HEADERS);
    return res.status(200).send(doc);
  } catch (err) {
    return next(err);
  }
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/portfolio", portfolioRoutes);

app.use((req, _res, next) => {
  next(new AppError(`Cannot find ${req.originalUrl} on this server`, 404));
});

app.use((err, _req, res, _next) => {
  let statusCode = Number(err.statusCode || err.status) || 500;
  if (statusCode < 400 || statusCode > 599) statusCode = 500;
  let message = err.message;
  // AppError = ours; `expose` = body-parser / http-errors client errors (e.g. malformed JSON).
  let safeToShow = err.isOperational === true || err.expose === true;

  if (err.name === "ValidationError" && err.errors) {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(". ");
    safeToShow = true;
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid identifier";
    safeToShow = true;
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "Resource already exists";
    safeToShow = true;
  }

  if (statusCode >= 500) {
    console.error("[ERROR]", err);
  }

  return res.status(statusCode).json({
    status: statusCode >= 500 ? "error" : "fail",
    message: safeToShow || !config.isProd ? message : "Something went wrong on the server",
    ...(!config.isProd && { stack: err.stack }),
  });
});

if (require.main === module && !process.env.VERCEL) {
  connectDB()
    .then(() => {
      app.listen(config.port, () => {
        console.log(`Server listening on http://localhost:${config.port}`);
      });
    })
    .catch((err) => {
      console.error("Failed to start server:", err.message);
      process.exit(1);
    });
}

module.exports = app;