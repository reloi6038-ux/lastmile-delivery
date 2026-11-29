// src/middleware/errorHandler.js
// Central error handler. Must be registered LAST in app.js.

const logger = require("../config/logger");
const env = require("../config/env");

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let errors = err.errors || null;

  if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  }

  if (err.code === 11000) {
    statusCode = 409;
    message = "Duplicate record";
    errors = Object.keys(err.keyValue || {}).map((k) => ({
      field: k,
      message: k + " already exists",
    }));
  }

  if (err.name === "CastError" && err.kind === "ObjectId") {
    statusCode = 400;
    message = "Invalid identifier";
  }

  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid authentication token";
  }
  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Authentication token expired";
  }

  if (statusCode >= 500) {
    logger.error(err.stack || message);
  } else {
    logger.debug(statusCode + " " + req.method + " " + req.originalUrl + " — " + message);
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;
  if (!env.isProduction && statusCode >= 500) body.stack = err.stack;

  return res.status(statusCode).json(body);
}

module.exports = errorHandler;