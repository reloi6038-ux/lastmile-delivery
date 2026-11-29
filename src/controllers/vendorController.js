// src/controllers/vendorController.js
const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const vendorService = require("../services/vendorService");
const analyticsService = require("../services/analyticsService");
const deliveryService = require("../services/deliveryService");

const getProfile = asyncHandler(async (req, res) => {
  const profile = await vendorService.getProfile(req.user._id);
  return apiResponse.success(res, { message: "Vendor profile", data: profile });
});

const updateProfile = asyncHandler(async (req, res) => {
  const profile = await vendorService.updateProfile(req.user._id, req.body);
  return apiResponse.success(res, { message: "Vendor profile updated", data: profile });
});

const getStats = asyncHandler(async (req, res) => {
  const stats = await vendorService.getStats(req.user._id);
  return apiResponse.success(res, { message: "Vendor stats", data: stats });
});

const getTrends = asyncHandler(async (req, res) => {
  const months = Math.min(parseInt(req.query.months, 10) || 12, 24);
  const data = await analyticsService.getVendorTrends(req.user._id, { months });
  return apiResponse.success(res, { message: "Vendor trends", data });
});

const exportCsv = asyncHandler(async (req, res) => {
  await deliveryService.exportDeliveriesCsv(req.user, req.query, res);
});

module.exports = { getProfile, updateProfile, getStats, getTrends, exportCsv };