// src/controllers/admin/adminAnalyticsController.js
const asyncHandler = require("../../utils/asyncHandler");
const apiResponse = require("../../utils/apiResponse");
const analyticsService = require("../../services/analyticsService");

const overview = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAdminOverview();
  return apiResponse.success(res, { message: "Admin overview", data });
});

const trends = asyncHandler(async (req, res) => {
  const months = Math.min(parseInt(req.query.months, 10) || 12, 24);
  const data = await analyticsService.getAdminTrends({ months });
  return apiResponse.success(res, { message: "Admin trends", data });
});

module.exports = { overview, trends };