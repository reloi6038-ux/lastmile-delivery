// src/controllers/trackingController.js
// Public tracking endpoint (no auth).

const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const trackingService = require("../services/trackingService");

const track = asyncHandler(async (req, res) => {
  const data = await trackingService.getPublicTracking(req.params.reference);
  return apiResponse.success(res, { message: "Tracking info", data });
});

module.exports = { track };