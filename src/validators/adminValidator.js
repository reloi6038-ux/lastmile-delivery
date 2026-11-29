// src/validators/adminValidator.js
// express-validator chains for admin endpoints.

const { body, param } = require("express-validator");

const assignRider = [
  param("deliveryId").isMongoId().withMessage("Invalid delivery id"),
  body("riderId").isMongoId().withMessage("Valid riderId is required"),
  body("note")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 300 })
    .withMessage("Note must be up to 300 characters"),
];

const reassignRider = [
  param("deliveryId").isMongoId().withMessage("Invalid delivery id"),
  body("riderId").isMongoId().withMessage("Valid riderId is required"),
  body("note")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 300 })
    .withMessage("Note must be up to 300 characters"),
];

const deliveryIdParam = [param("deliveryId").isMongoId().withMessage("Invalid delivery id")];

const riderIdParam = [param("riderId").isMongoId().withMessage("Invalid rider id")];

module.exports = { assignRider, reassignRider, deliveryIdParam, riderIdParam };