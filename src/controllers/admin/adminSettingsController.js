// src/controllers/admin/adminSettingsController.js
// PHASE 16 will implement this controller.
// Purpose: Admin settings endpoints.

const AppError = require("../../utils/AppError");

function notImplemented(req, res, next) {
  return next(AppError.internal("Admin settings endpoints. - controller not yet implemented (Phase 16)."));
}

module.exports = { notImplemented };