// src/controllers/userController.js
// HTTP endpoints for user profile and account management.

const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const userService = require("../services/userService");
const { clearAuthCookies } = require("../utils/tokenUtils");

const getMe = asyncHandler(async (req, res) => {
  const profile = await userService.getProfile(req.user._id);
  return apiResponse.success(res, { message: "Current user", data: profile });
});

const updateMe = asyncHandler(async (req, res) => {
  const updated = await userService.updateProfile(req.user._id, req.body);
  return apiResponse.success(res, { message: "Profile updated", data: updated });
});

const updateNotifications = asyncHandler(async (req, res) => {
  const updated = await userService.updateProfile(req.user._id, {
    notificationPreferences: req.body,
  });
  return apiResponse.success(res, {
    message: "Notification preferences updated",
    data: updated.notificationPreferences,
  });
});

const deactivateMe = asyncHandler(async (req, res) => {
  await userService.deactivateAccount(req.user._id);
  clearAuthCookies(res);
  return apiResponse.success(res, {
    message: "Account deactivated. You have been logged out.",
  });
});

module.exports = { getMe, updateMe, updateNotifications, deactivateMe };