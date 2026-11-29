// src/middleware/authorize.js
// Role-based guard. Must run AFTER authenticate.
// Fails closed with 403 on role mismatch.

const AppError = require("../utils/AppError");

function authorize(...allowedRoles) {
  return function guard(req, res, next) {
    if (!req.user) return next(AppError.unauthenticated("Authentication required"));
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        AppError.forbidden(
          "This resource requires role: " + allowedRoles.join(" or ")
        )
      );
    }
    return next();
  };
}

module.exports = authorize;