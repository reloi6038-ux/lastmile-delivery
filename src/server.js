// src/server.js
// Entry point. Validates env, connects DB, starts HTTP server on 0.0.0.0.

const { env, logger, db, validateEnv } = require("./config");
const app = require("./app");

async function start() {
  try {
    // Fail fast on bad env in production (env.js already throws; this is defense in depth).
    const check = validateEnv(process.env, env.nodeEnv);
    if (!check.ok) {
      const lines = check.errors.map((e) => "  - " + e.field + ": " + e.message).join("\n");
      logger.error("[server] Environment validation failed:\n" + lines);
      if (env.isProduction) {
        process.exit(1);
      }
    }

    await db.connectDatabase();

    const server = app.listen(env.port, "0.0.0.0", () => {
      logger.info("[server] Listening on 0.0.0.0:" + env.port + " (" + env.nodeEnv + ")");
    });

    const shutdown = async (signal) => {
      logger.info("[server] Received " + signal + ", shutting down...");
      server.close(async () => {
        try {
          await db.disconnectDatabase();
          logger.info("[server] Shutdown complete");
          process.exit(0);
        } catch (err) {
          logger.error("[server] Shutdown error", { error: err.message });
          process.exit(1);
        }
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    process.on("unhandledRejection", (reason) => {
      logger.error("[server] Unhandled rejection", { reason: String(reason) });
    });
    process.on("uncaughtException", (err) => {
      logger.error("[server] Uncaught exception", { error: err.message, stack: err.stack });
      shutdown("uncaughtException");
    });
  } catch (err) {
    logger.error("[server] Failed to start", { error: err.message, stack: err.stack });
    process.exit(1);
  }
}

start();