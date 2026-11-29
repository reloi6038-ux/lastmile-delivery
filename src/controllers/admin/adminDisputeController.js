// src/controllers/admin/adminDisputeController.js
const asyncHandler = require("../../utils/asyncHandler");
const apiResponse = require("../../utils/apiResponse");
const disputeService = require("../../services/disputeService");

const list = asyncHandler(async (req, res) => {
  const result = await disputeService.listDisputes(req.user, req.query);
  return apiResponse.success(res, { message: "All disputes", data: result.items, meta: result.meta });
});

const resolve = asyncHandler(async (req, res) => {
  const dispute = await disputeService.resolveDispute(req.user._id, req.params.id, req.body);
  return apiResponse.success(res, { message: "Dispute updated", data: dispute });
});

module.exports = { list, resolve };