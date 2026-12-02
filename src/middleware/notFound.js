// src/middleware/notFound.js
// Serves the HTML 404 page for browser requests, JSON for API.

const path = require("path");
const fs = require("fs");
const AppError = require("../utils/AppError");

function notFound(req, res, next) {
  const wantsHtml = req.accepts(["html", "json"]) === "html";
  const isGet = req.method === "GET" || req.method === "HEAD";
  const isApiPath = req.originalUrl.startsWith("/api/");

  if (wantsHtml && isGet && !isApiPath) {
    const filePath = path.join(__dirname, "../../public/pages/404.html");
    if (fs.existsSync(filePath)) {
      return res.status(404).sendFile(filePath);
    }
  }

  next(AppError.notFound("Route not found: " + req.method + " " + req.originalUrl));
}

module.exports = notFound;