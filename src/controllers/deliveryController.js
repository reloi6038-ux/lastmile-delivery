// src/controllers/deliveryController.js
// HTTP endpoints for delivery management.

const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const deliveryService = require("../services/deliveryService");

const create = asyncHandler(async (req, res) => {
  const delivery = await deliveryService.createDelivery(req.user._id, req.body);
  return apiResponse.created(res, { message: "Delivery created", data: delivery });
});

const list = asyncHandler(async (req, res) => {
  const result = await deliveryService.listDeliveries(req.user, req.query);
  return apiResponse.success(res, {
    message: "Deliveries",
    data: result.items,
    meta: result.meta,
  });
});

const getOne = asyncHandler(async (req, res) => {
  const delivery = await deliveryService.getDelivery(req.params.id, req.user);
  return apiResponse.success(res, { message: "Delivery", data: delivery });
});

const cancel = asyncHandler(async (req, res) => {
  const delivery = await deliveryService.cancelDelivery(
    req.params.id,
    req.user,
    req.body.reason
  );
  return apiResponse.success(res, { message: "Delivery cancelled", data: delivery });
});

module.exports = { create, list, getOne, cancel };