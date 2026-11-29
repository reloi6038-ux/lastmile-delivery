// src/controllers/admin/adminDeliveryController.js
const asyncHandler = require("../../utils/asyncHandler");
const apiResponse = require("../../utils/apiResponse");
const deliveryService = require("../../services/deliveryService");

const list = asyncHandler(async (req, res) => {
  const result = await deliveryService.listDeliveries(req.user, req.query);
  return apiResponse.success(res, {
    message: "All deliveries",
    data: result.items,
    meta: result.meta,
  });
});

const getOne = asyncHandler(async (req, res) => {
  const delivery = await deliveryService.getDelivery(req.params.id, req.user);
  return apiResponse.success(res, { message: "Delivery", data: delivery });
});

const exportCsv = asyncHandler(async (req, res) => {
  await deliveryService.exportDeliveriesCsv(req.user, req.query, res);
});

module.exports = { list, getOne, exportCsv };