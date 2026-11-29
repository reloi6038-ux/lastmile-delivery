// src/controllers/authController.js
// HTTP endpoints for authentication.

const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const authService = require("../services/authService");
const {
  setAuthCookies,
  clearAuthCookies,
} = require("../utils/tokenUtils");
const { COOKIE_NAMES } = require("../config/constants");
const env = require("../config/env");

const registerVendor = asyncHandler(async (req, res) => {
  const user = await authService.registerVendor(req.body);
  return apiResponse.created(res, { message: "Vendor registered", data: user });
});

const registerRider = asyncHandler(async (req, res) => {
  const user = await authService.registerRider(req.body);
  return apiResponse.created(res, {
    message: "Rider registered. Verification pending.",
    data: user,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  setAuthCookies(res, result.accessToken, result.refreshToken);
  return apiResponse.success(res, { message: "Login successful", data: { user: result.user } });
});

const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies[COOKIE_NAMES.REFRESH_TOKEN];
  const result = await authService.refreshSession(token);
  setAuthCookies(res, result.accessToken, result.refreshToken);
  return apiResponse.success(res, { message: "Session refreshed", data: { user: result.user } });
});

const logout = asyncHandler(async (req, res) => {
  clearAuthCookies(res);
  return apiResponse.success(res, { message: "Logged out" });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body.email);
  // Never reveal if the email exists.
  const payload = { delivered: result.delivered };
  // In development only, return the raw token so you can test without email.
  if (env.isDevelopment && result.rawToken) {
    payload.devToken = result.rawToken;
    payload.devNote = "Returned only in development. In production, email this token.";
  }
  return apiResponse.success(res, {
    message: "If that email exists, a reset link has been sent.",
    data: payload,
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body);
  return apiResponse.success(res, { message: "Password has been reset. Please log in." });
});

const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user._id, req.body);
  clearAuthCookies(res); // force re-login
  return apiResponse.success(res, {
    message: "Password changed. Please log in again.",
  });
});

module.exports = {
  registerVendor,
  registerRider,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
};