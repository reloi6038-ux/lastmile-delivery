// src/controllers/admin/adminSettingsController.js
const asyncHandler = require("../../utils/asyncHandler");
const apiResponse = require("../../utils/apiResponse");
const settingsService = require("../../services/settingsService");

const get = asyncHandler(async (req, res) => {
  const settings = await settingsService.getSettings();
  return apiResponse.success(res, { message: "Platform settings", data: settings.toJSON() });
});

const update = asyncHandler(async (req, res) => {
  const updated = await settingsService.updateSettings(req.user._id, req.body);
  return apiResponse.success(res, { message: "Settings updated", data: updated });
});

module.exports = { get, update };