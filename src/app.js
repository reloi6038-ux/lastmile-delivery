// src/app.js
// Builds the Express application. Does NOT call listen().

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

// Security headers. In production, CSP is enabled with directives that match
// exactly what the frontend loads: Google Fonts, Unsplash, Pravatar, Cloudinary,
// inline scripts, and inline event handlers.
app.use(
  helmet({
    contentSecurityPolicy: env.isProduction
      ? {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: [
              "'self'",
              "'unsafe-inline'", // inline <script> blocks on every HTML page
            ],
            scriptSrcAttr: [
              "'unsafe-inline'", // inline onclick/onchange handlers
            ],
            styleSrc: [
              "'self'",
              "'unsafe-inline'", // inline <style> blocks and style="" attributes
              "https://fonts.googleapis.com",
            ],
            imgSrc: [
              "'self'",
              "data:",
              "https://res.cloudinary.com",   // rider document uploads
              "https://images.unsplash.com",  // hero photo
              "https://i.pravatar.cc",        // avatar stack
            ],
            connectSrc: ["'self'"],
            fontSrc: [
              "'self'",
              "https://fonts.gstatic.com",    // actual font files
            ],
            objectSrc: ["'none'"],
            frameAncestors: ["'none'"],
            baseUri: ["'self'"],
            formAction: ["'self'"],
          },
        }
      : false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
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

// Service worker must be served with no-cache and correct MIME type.
// Registering from /service-worker.js gives it "/" scope automatically.
app.get("/service-worker.js", (req, res) => {
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.setHeader("Service-Worker-Allowed", "/");
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.sendFile(path.resolve(__dirname, "../public/service-worker.js"));
});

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