// src/validators/statusValidator.js
// express-validator chains for delivery status endpoints.

const { body, param } = require("express-validator");

const updateStatus = [
  param("id").isMongoId().withMessage("Invalid delivery id"),
  body("action")
    .isString()
    .isIn(["accept", "reject", "picked_up", "in_transit", "delivered", "failed"])
    .withMessage(
      "action must be one of: accept, reject, picked_up, in_transit, delivered, failed"
    ),
  body("reason")
    .if(body("action").isIn(["reject", "failed"]))
    .isString()
    .trim()
    .isLength({ min: 3, max: 500 })
    .withMessage("reason is required (3-500 characters) for reject/failed"),
  body("code")
    .if(body("action").equals("delivered"))
    .isString()
    .trim()
    .isLength({ min: 4, max: 12 })
    .withMessage("code is required for delivered (4-12 characters)"),
];

const deliveryIdParam = [param("id").isMongoId().withMessage("Invalid delivery id")];

module.exports = { updateStatus, deliveryIdParam };