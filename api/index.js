// api/index.js
// Vercel serverless entry point.
// Exports an async handler that:
//   1. Ensures MongoDB is connected (reuses cached connection on warm starts)
//   2. Delegates to the Express app
// NEVER calls app.listen() — Vercel provides the HTTP listener.

const app = require("../src/app");
const { connectDatabase } = require("../src/config/db");
const logger = require("../src/config/logger");

// Cache the connect promise across warm invocations.
let dbPromise = null;

async function ensureDb() {
  if (!dbPromise) {
    dbPromise = connectDatabase().catch((err) => {
      // Reset so the next invocation retries.
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

module.exports = async function handler(req, res) {
  try {
    await ensureDb();
  } catch (err) {
    logger.error("[vercel] DB connect failed", { error: err.message });
    return res.status(500).json({
      success: false,
      message: "Database unavailable. Please try again.",
    });
  }
  return app(req, res);
};