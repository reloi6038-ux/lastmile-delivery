// src/config/env.js
// Loads the correct .env file based on NODE_ENV, validates it,
// and exports a frozen, preset-aware config object.

const path = require("path");
const dotenv = require("dotenv");
const { validateEnv } = require("./validateEnv");

const nodeEnv = process.env.NODE_ENV || "development";
const envFile = nodeEnv === "test" ? ".env.test" : ".env";
const envPath = path.resolve(__dirname, "../../", envFile);

// Load .env (or .env.test) without overriding already-set variables.
dotenv.config({ path: envPath });

// Recompute after dotenv has loaded NODE_ENV from the file (if not already set).
const resolvedEnv = process.env.NODE_ENV || "development";

const { ok, errors } = validateEnv(process.env, resolvedEnv);
if (!ok) {
  const lines = errors.map((e) => "  - " + e.field + ": " + e.message).join("\n");
  const message =
    "[env] Environment validation failed (" + resolvedEnv + "). Fix the following:\n" + lines;
  // eslint-disable-next-line no-console
  console.error(message);
  if (resolvedEnv === "production") {
    // In production, fail fast — do not boot with a broken config.
    throw new Error(message);
  }
  // In dev/test, warn but continue so local experiments are not blocked.
}

const isProduction = resolvedEnv === "production";
const isTest = resolvedEnv === "test";
const isDevelopment = !isProduction && !isTest;

// Choose the correct Mongo URI per preset.
const mongoUri = isTest
  ? process.env.MONGODB_URI_TEST || ""
  : process.env.MONGODB_URI || "";

const env = Object.freeze({
  nodeEnv: resolvedEnv,
  isProduction,
  isDevelopment,
  isTest,

  port: parseInt(process.env.PORT, 10) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5000",

  mongoUri,

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || "dev-access-secret-change-me",
    refreshSecret: process.env.JWT_REFRESH_SECRET || "dev-refresh-secret-change-me",
    accessExpires: process.env.JWT_ACCESS_EXPIRES || "15m",
    refreshExpires: process.env.JWT_REFRESH_EXPIRES || "7d",
  },

  cookieSecret: process.env.COOKIE_SECRET || "dev-cookie-secret-change-me",

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
    folder: process.env.CLOUDINARY_FOLDER || "last-mile-delivery",
  },

  admin: {
    name: process.env.ADMIN_NAME || "Platform Administrator",
    email: process.env.ADMIN_EMAIL || "admin@lastmile.local",
    password: process.env.ADMIN_PASSWORD || "ChangeMe!2025",
  },

  rateLimit: {
    windowMinutes: parseInt(process.env.RATE_LIMIT_WINDOW_MINUTES, 10) || 15,
    max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
    authMax: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 10,
    trackingMax: parseInt(process.env.TRACKING_RATE_LIMIT_MAX, 10) || 20,
    disabled: isTest, // rate limiting is always off in test mode
  },
});

module.exports = env;