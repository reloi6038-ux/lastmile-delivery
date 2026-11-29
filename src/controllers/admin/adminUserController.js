// src/controllers/admin/adminUserController.js
// PHASE 23 will implement this controller.
// Purpose: Admin user management endpoints.

const AppError = require("../../utils/AppError");

function notImplemented(req, res, next) {
  return next(AppError.internal("Admin user management endpoints. - controller not yet implemented (Phase 23)."));
}

module.exports = { notImplemented };