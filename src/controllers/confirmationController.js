// src/controllers/confirmationController.js
// Vendor confirms delivery + records manual payment.

const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const confirmationService = require("../services/confirmationService");

const confirm = asyncHandler(async (req, res) => {
  const data = await confirmationService.confirmDelivery(
    req.user._id,
    req.params.id,
    req.body.notes
  );
  return apiResponse.success(res, { message: "Delivery confirmed", data });
});

const recordPayment = asyncHandler(async (req, res) => {
  const data = await confirmationService.recordPayment(
    req.user._id,
    req.params.id,
    req.body
  );
  return apiResponse.success(res, { message: "Payment recorded", data });
});

const listPayments = asyncHandler(async (req, res) => {
  const result = await confirmationService.listForVendor(req.user._id, req.query);
  return apiResponse.success(res, {
    message: "Payment records",
    data: result.items,
    meta: result.meta,
  });
});

module.exports = { confirm, recordPayment, listPayments };