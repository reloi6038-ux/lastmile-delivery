// src/controllers/admin/adminAssignmentController.js
// Admin endpoints for the assignment center.

const asyncHandler = require("../../utils/asyncHandler");
const apiResponse = require("../../utils/apiResponse");
const assignmentService = require("../../services/assignmentService");

const listPending = asyncHandler(async (req, res) => {
  const result = await assignmentService.listPendingDeliveries(req.query);
  return apiResponse.success(res, {
    message: "Pending deliveries",
    data: result.items,
    meta: result.meta,
  });
});

const listAvailableRiders = asyncHandler(async (req, res) => {
  const result = await assignmentService.listAvailableRiders(req.query);
  return apiResponse.success(res, {
    message: "Available riders",
    data: result.items,
    meta: result.meta,
  });
});

const getWorkload = asyncHandler(async (req, res) => {
  const result = await assignmentService.getRiderWorkload(req.params.riderId);
  return apiResponse.success(res, { message: "Rider workload", data: result });
});

const assign = asyncHandler(async (req, res) => {
  const delivery = await assignmentService.assignRider({
    adminId: req.user._id,
    deliveryId: req.params.deliveryId,
    riderId: req.body.riderId,
    note: req.body.note || "",
  });
  return apiResponse.success(res, { message: "Rider assigned", data: delivery });
});

const reassign = asyncHandler(async (req, res) => {
  const delivery = await assignmentService.reassignRider({
    adminId: req.user._id,
    deliveryId: req.params.deliveryId,
    riderId: req.body.riderId,
    note: req.body.note || "",
  });
  return apiResponse.success(res, { message: "Rider reassigned", data: delivery });
});

module.exports = { listPending, listAvailableRiders, getWorkload, assign, reassign };