// src/middleware/authenticate.js
// Verifies the JWT access token from the httpOnly cookie,
// attaches req.user, and enforces passwordChangedAt invalidation.

const AppError = require("../utils/AppError");
const { verifyAccessToken } = require("../utils/tokenUtils");
const { COOKIE_NAMES } = require("../config/constants");
const { User } = require("../models");
const { USER_STATUS } = require("../constants/status");

async function authenticate(req, res, next) {
  try {
    const token = req.cookies[COOKIE_NAMES.ACCESS_TOKEN];
    if (!token) throw AppError.unauthenticated("Authentication required");

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (err) {
      throw AppError.unauthenticated("Invalid or expired access token");
    }

    const user = await User.findById(payload.sub);
    if (!user) throw AppError.unauthenticated("User no longer exists");
    if (user.status !== USER_STATUS.ACTIVE) throw AppError.forbidden("Account is " + user.status);

    // Invalidate if password changed after token issuance.
    if (user.passwordChangedAt) {
      const issuedAtSeconds = payload.iat;
      const changedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000);
      if (issuedAtSeconds < changedAtSeconds) {
        throw AppError.unauthenticated("Session expired. Please log in again.");
      }
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = authenticate;