// src/middleware/notFound.js
// Runs after all routes. Any unmatched request returns 404.

const AppError = require("../utils/AppError");

function notFound(req, res, next) {
  next(AppError.notFound("Route not found: " + req.method + " " + req.originalUrl));
}

module.exports = notFound;