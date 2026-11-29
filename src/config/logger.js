// src/config/logger.js
// Winston logger. Console in dev; JSON to stdout in production.

const path = require("path");
const fs = require("fs");
const winston = require("winston");
const env = require("./env");

const logsDir = path.resolve(__dirname, "../../logs");
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: "HH:mm:ss" }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const rest = Object.keys(meta).length ? " " + JSON.stringify(meta) : "";
    return timestamp + " " + level + ": " + message + rest;
  })
);

const jsonFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

const transports = [
  new winston.transports.Console({
    format: env.isProduction ? jsonFormat : consoleFormat,
  }),
];

if (env.isDevelopment) {
  transports.push(
    new winston.transports.File({
      filename: path.join(logsDir, "error.log"),
      level: "error",
      format: jsonFormat,
    })
  );
}

const logger = winston.createLogger({
  level: env.isProduction ? "info" : "debug",
  defaultMeta: { service: "last-mile-delivery" },
  transports,
});

module.exports = logger;