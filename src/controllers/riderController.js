// src/controllers/riderController.js
const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const riderService = require("../services/riderService");
const analyticsService = require("../services/analyticsService");

const getProfile = asyncHandler(async (req, res) => {
  const data = await riderService.getProfile(req.user._id);
  return apiResponse.success(res, { message: "Rider profile", data });
});

const updateProfile = asyncHandler(async (req, res) => {
  const data = await riderService.updateProfile(req.user._id, req.body);
  return apiResponse.success(res, { message: "Rider profile updated", data });
});

const uploadPhoto = asyncHandler(async (req, res) => {
  const data = await riderService.uploadProfilePhoto(req.user._id, req.file);
  return apiResponse.success(res, { message: "Profile photo uploaded", data });
});

const uploadDocument = asyncHandler(async (req, res) => {
  const data = await riderService.uploadDocument(req.user._id, req.file, req.body.type);
  return apiResponse.created(res, { message: "Document uploaded", data });
});

const setAvailability = asyncHandler(async (req, res) => {
  const data = await riderService.setAvailability(req.user._id, req.body.availability);
  return apiResponse.success(res, { message: "Availability updated", data });
});

const getStats = asyncHandler(async (req, res) => {
  const data = await riderService.getStats(req.user._id);
  return apiResponse.success(res, { message: "Rider stats", data });
});

const getTrends = asyncHandler(async (req, res) => {
  const months = Math.min(parseInt(req.query.months, 10) || 12, 24);
  const data = await analyticsService.getRiderTrends(req.user._id, { months });
  return apiResponse.success(res, { message: "Rider trends", data });
});

module.exports = { getProfile, updateProfile, uploadPhoto, uploadDocument, setAvailability, getStats, getTrends };