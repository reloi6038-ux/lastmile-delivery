// src/validators/deliveryValidator.js
const { body, param, query } = require("express-validator");

const createDelivery = [
  body("pickup").isObject().withMessage("pickup is required"),
  body("pickup.address").isString().trim().isLength({ min: 5, max: 300 }).withMessage("Pickup address must be 5-300 characters"),
  body("pickup.area").optional().isString().trim().isLength({ max: 120 }),
  body("pickup.contactName").optional().isString().trim().isLength({ max: 100 }),
  body("pickup.contactPhone").optional().isString().trim().matches(/^\+?[0-9\s\-()]{7,20}$/).withMessage("Invalid pickup phone"),

  body("destination").isObject().withMessage("destination is required"),
  body("destination.address").isString().trim().isLength({ min: 5, max: 300 }).withMessage("Destination address must be 5-300 characters"),
  body("destination.area").optional().isString().trim().isLength({ max: 120 }),
  body("destination.recipientName").isString().trim().isLength({ min: 2, max: 100 }).withMessage("Recipient name must be 2-100 characters"),
  body("destination.recipientPhone").isString().trim().matches(/^\+?[0-9\s\-()]{7,20}$/).withMessage("Invalid recipient phone"),

  body("package").isObject().withMessage("package is required"),
  body("package.description").isString().trim().isLength({ min: 3, max: 500 }).withMessage("Package description must be 3-500 characters"),
  body("package.category").isString().isIn(["documents","clothing","food","electronics","cosmetics","fragile","other"]).withMessage("Invalid package category"),
  body("package.sizeOrWeight").optional().isString().trim().isLength({ max: 60 }),
  body("package.specialInstructions").optional().isString().trim().isLength({ max: 500 }),

  body("preferredDeliveryDate").optional().isISO8601(),
  body("deliveryFee").isFloat({ min: 0 }).withMessage("deliveryFee must be a non-negative number"),
  body("paymentOnArrival").optional().isBoolean(),
];

const listDeliveries = [
  query("page").optional().isInt({ min: 1 }),
  query("limit").optional().isInt({ min: 1, max: 100 }),
  query("status").optional().isString(),
  query("search").optional().isString().isLength({ max: 40 }),
  query("from").optional().isISO8601(),
  query("to").optional().isISO8601(),
  query("category").optional().isString(),
  query("paymentStatus").optional().isIn(["unpaid", "paid_on_arrival", "disputed"]),
  query("vendorId").optional().isMongoId(),
  query("riderId").optional().isMongoId(),
];

const deliveryIdParam = [param("id").isMongoId().withMessage("Invalid delivery id")];

const cancelDelivery = [
  ...deliveryIdParam,
  body("reason").optional().isString().trim().isLength({ max: 500 }),
];

module.exports = { createDelivery, listDeliveries, deliveryIdParam, cancelDelivery };