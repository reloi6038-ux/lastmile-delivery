// src/services/userService.js
// Business logic for user profile read/update, notification preferences,
// and account deactivation.

const AppError = require("../utils/AppError");
const { User, VendorProfile, RiderProfile } = require("../models");
const { USER_STATUS } = require("../constants/status");
const { ROLES } = require("../constants/roles");
const pick = require("../utils/pick");

const EDITABLE_FIELDS = ["fullName", "phone", "notificationPreferences"];

/**
 * Returns the user + their role-specific profile.
 * Never returns password or passwordChangedAt.
 */
async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw AppError.notFound("User not found");

  let vendorProfile = null;
  let riderProfile = null;

  if (user.role === ROLES.VENDOR) {
    vendorProfile = await VendorProfile.findOne({ userId: user._id });
  } else if (user.role === ROLES.RIDER) {
    riderProfile = await RiderProfile.findOne({ userId: user._id });
  }

  return {
    user: user.toJSON(),
    vendorProfile: vendorProfile ? vendorProfile.toJSON() : null,
    riderProfile: riderProfile ? riderProfile.toJSON() : null,
  };
}

/**
 * Updates allowlisted fields only.
 * Validates phone/notificationPreferences structurally.
 */
async function updateProfile(userId, patch) {
  const safe = pick(patch, EDITABLE_FIELDS);

  // Validate notificationPreferences if provided.
  if (safe.notificationPreferences) {
    const prefs = safe.notificationPreferences;
    if (typeof prefs !== "object" || Array.isArray(prefs)) {
      throw AppError.badRequest("notificationPreferences must be an object");
    }
    const allowed = ["inApp", "email"];
    for (const key of Object.keys(prefs)) {
      if (!allowed.includes(key)) {
        throw AppError.badRequest("Unknown notification preference: " + key);
      }
      if (typeof prefs[key] !== "boolean") {
        throw AppError.badRequest("notificationPreference." + key + " must be a boolean");
      }
    }
  }

  if (Object.keys(safe).length === 0) {
    throw AppError.badRequest("No editable fields provided");
  }

  const user = await User.findById(userId);
  if (!user) throw AppError.notFound("User not found");

  // Merge notification preferences rather than replace (so partial updates work).
  if (safe.notificationPreferences) {
    user.notificationPreferences = {
      inApp: safe.notificationPreferences.inApp ?? user.notificationPreferences.inApp,
      email: safe.notificationPreferences.email ?? user.notificationPreferences.email,
    };
    delete safe.notificationPreferences;
  }

  for (const [key, value] of Object.entries(safe)) {
    user[key] = value;
  }

  await user.save();
  return user.toJSON();
}

/**
 * Deactivate the account. Sets status to deactivated.
 * Cannot deactivate an admin (safety guard — admins must be demoted first).
 */
async function deactivateAccount(userId) {
  const user = await User.findById(userId);
  if (!user) throw AppError.notFound("User not found");

  if (user.role === ROLES.ADMIN) {
    throw AppError.forbidden("Admins cannot deactivate their own account");
  }

  if (user.status === USER_STATUS.DEACTIVATED) {
    throw AppError.badRequest("Account is already deactivated");
  }

  user.status = USER_STATUS.DEACTIVATED;
  await user.save();
  return user.toJSON();
}

module.exports = {
  getProfile,
  updateProfile,
  deactivateAccount,
  EDITABLE_FIELDS,
};