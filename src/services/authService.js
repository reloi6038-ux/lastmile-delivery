// src/services/authService.js
// Business logic for registration, login, refresh, logout, and password reset.

const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const AppError = require("../utils/AppError");
const { User, VendorProfile, RiderProfile, PasswordResetToken } = require("../models");
const { ROLES } = require("../constants/roles");
const { USER_STATUS, RIDER_VERIFICATION, RIDER_AVAILABILITY } = require("../constants/status");
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require("../utils/tokenUtils");

/**
 * Register a vendor.
 * Creates User (role=vendor) + VendorProfile.
 */
async function registerVendor({ email, password, fullName, phone, businessName }) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw AppError.conflict("Email already registered");

  const user = await User.create({
    email: email.toLowerCase(),
    password,
    role: ROLES.VENDOR,
    fullName,
    phone,
  });

  await VendorProfile.create({ userId: user._id, businessName });

  return sanitizeUser(user);
}

/**
 * Register a rider.
 * Creates User (role=rider) + RiderProfile in pending verification.
 */
async function registerRider({ email, password, fullName, phone }) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw AppError.conflict("Email already registered");

  const user = await User.create({
    email: email.toLowerCase(),
    password,
    role: ROLES.RIDER,
    fullName,
    phone,
  });

  await RiderProfile.create({
    userId: user._id,
    verificationStatus: RIDER_VERIFICATION.PENDING,
    availability: RIDER_AVAILABILITY.UNAVAILABLE,
  });

  return sanitizeUser(user);
}

/**
 * Login. Returns tokens and sanitized user.
 * Enforces active status.
 */
async function login({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user) throw AppError.unauthenticated("Invalid email or password");

  if (user.status !== USER_STATUS.ACTIVE) {
    throw AppError.forbidden("Account is " + user.status + ". Contact support.");
  }

  const ok = await user.comparePassword(password);
  if (!ok) throw AppError.unauthenticated("Invalid email or password");

  user.lastLoginAt = new Date();
  await user.save();

  return {
    user: sanitizeUser(user),
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
  };
}

/**
 * Refresh tokens. Rotates both. Verifies the refresh token,
 * loads the user, and returns a fresh pair.
 */
async function refreshSession(refreshToken) {
  if (!refreshToken) throw AppError.unauthenticated("No refresh token provided");

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (err) {
    throw AppError.unauthenticated("Invalid or expired refresh token");
  }

  const user = await User.findById(payload.sub);
  if (!user) throw AppError.unauthenticated("User no longer exists");
  if (user.status !== USER_STATUS.ACTIVE) throw AppError.forbidden("Account is " + user.status);

  return {
    user: sanitizeUser(user),
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
  };
}

/**
 * Forgot password. Generates a random token, stores its hash,
 * returns the RAW token only in development.
 */
async function forgotPassword(email) {
  const user = await User.findOne({ email: email.toLowerCase() });
  // Do not reveal whether the email exists.
  if (!user) {
    return { delivered: false };
  }

  const raw = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

  await PasswordResetToken.create({ userId: user._id, tokenHash, expiresAt });

  return { delivered: true, rawToken: raw, email: user.email };
}

/**
 * Reset password using a raw token.
 */
async function resetPassword({ token, newPassword }) {
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const doc = await PasswordResetToken.findOne({ tokenHash, usedAt: null });

  if (!doc) throw AppError.badRequest("Reset token is invalid or has been used");
  if (doc.expiresAt < new Date()) throw AppError.badRequest("Reset token has expired");

  const user = await User.findById(doc.userId).select("+password");
  if (!user) throw AppError.notFound("User not found");

  user.password = newPassword;
  await user.save(); // pre-save hook hashes + sets passwordChangedAt

  doc.usedAt = new Date();
  await doc.save();

  return { success: true };
}

/**
 * Change password (authenticated).
 */
async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select("+password");
  if (!user) throw AppError.notFound("User not found");

  const ok = await user.comparePassword(currentPassword);
  if (!ok) throw AppError.unauthenticated("Current password is incorrect");

  user.password = newPassword;
  await user.save();

  return { success: true };
}

function sanitizeUser(user) {
  const json = user.toJSON();
  delete json.password;
  delete json.passwordChangedAt;
  return json;
}

module.exports = {
  registerVendor,
  registerRider,
  login,
  refreshSession,
  forgotPassword,
  resetPassword,
  changePassword,
};