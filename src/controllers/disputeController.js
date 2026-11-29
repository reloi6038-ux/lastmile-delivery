// src/controllers/disputeController.js
const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const disputeService = require("../services/disputeService");

const create = asyncHandler(async (req, res) => {
  const dispute = await disputeService.createDispute(req.user._id, req.user.role, req.body);
  return apiResponse.created(res, { message: "Dispute raised", data: dispute });
});

const list = asyncHandler(async (req, res) => {
  const result = await disputeService.listDisputes(req.user, req.query);
  return apiResponse.success(res, { message: "Disputes", data: result.items, meta: result.meta });
});

module.exports = { create, list };