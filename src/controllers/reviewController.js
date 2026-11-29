// src/controllers/reviewController.js
const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const reviewService = require("../services/reviewService");

const create = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview(req.user._id, req.body);
  return apiResponse.created(res, { message: "Review submitted", data: review });
});

const list = asyncHandler(async (req, res) => {
  const result = await reviewService.listReviews(req.user, req.query);
  return apiResponse.success(res, {
    message: "Reviews",
    data: result.items,
    meta: result.meta,
  });
});

module.exports = { create, list };