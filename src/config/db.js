// src/config/db.js
// Real MongoDB Atlas connection via Mongoose.
// - Connects with a timeout
// - Retries on transient failures
// - Logs lifecycle events

const mongoose = require("mongoose");
const logger = require("./logger");
const env = require("./env");

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 3000;

// Connection lifecycle logging
mongoose.connection.on("connected", () => {
  logger.info("[db] MongoDB connected");
});
mongoose.connection.on("disconnected", () => {
  logger.warn("[db] MongoDB disconnected");
});
mongoose.connection.on("reconnected", () => {
  logger.info("[db] MongoDB reconnected");
});
mongoose.connection.on("error", (err) => {
  logger.error("[db] MongoDB connection error", { error: err.message });
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function connectDatabase() {
  if (!env.mongoUri) {
    throw new Error(
      "MONGODB_URI is not set. Add it to .env (see .env.example) before starting the server."
    );
  }

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      await mongoose.connect(env.mongoUri, {
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        maxPoolSize: 10,
      });
      logger.info("[db] Connection established (attempt " + attempt + ")");
      return;
    } catch (err) {
      logger.error(
        "[db] Connection attempt " + attempt + "/" + MAX_RETRIES + " failed: " + err.message
      );
      if (attempt === MAX_RETRIES) {
        throw new Error("Failed to connect to MongoDB after " + MAX_RETRIES + " attempts");
      }
      await sleep(RETRY_DELAY_MS);
    }
  }
}

async function disconnectDatabase() {
  if (mongoose.connection.readyState === 0) return;
  await mongoose.disconnect();
  logger.info("[db] Disconnected");
}

function getDbStatus() {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return states[mongoose.connection.readyState] || "unknown";
}

module.exports = { connectDatabase, disconnectDatabase, getDbStatus };