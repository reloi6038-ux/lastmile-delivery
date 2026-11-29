// src/app.js
// Builds the Express application. Does NOT call listen().
// Phase 5: imports consolidated config from src/config/index.js.

const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");

const { env, logger, db } = require("./config");
const apiResponse = require("./utils/apiResponse");
const { globalLimiter } = require("./middleware/rateLimiters");
const apiRoutes = require("./routes");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: env.isProduction
      ? {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https://res.cloudinary.com"],
            connectSrc: ["'self'"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            objectSrc: ["'none'"],
            frameAncestors: ["'none'"],
          },
        }
      : false,
    crossOriginEmbedderPolicy: false,
  })
);

const allowedOrigins = env.clientOrigin
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Not allowed by CORS: " + origin));
    },
    credentials: true,
  })
);

const morganStream = { write: (message) => logger.http(message.trim()) };
app.use(
  morgan(env.isProduction ? "combined" : "dev", {
    stream: morganStream,
    skip: (req) => req.path === "/api/v1/health",
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser(env.cookieSecret));

const publicDir = path.resolve(__dirname, "../public");
app.use(express.static(publicDir, { extensions: ["html"] }));

app.get("/api/v1/health", (req, res) => {
  apiResponse.success(res, {
    message: "Health OK",
    data: {
      status: "ok",
      environment: env.nodeEnv,
      uptimeSeconds: Math.round(process.uptime()),
      db: db.getDbStatus(),
      timestamp: new Date().toISOString(),
    },
  });
});

app.use("/api/v1", globalLimiter, apiRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;