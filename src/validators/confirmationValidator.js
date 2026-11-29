// src/validators/confirmationValidator.js
// express-validator chains for confirmation + payment endpoints.

const { body, param, query } = require("express-validator");
const { PAYMENT_STATUS } = require("../constants/status");

const confirmDelivery = [
  param("id").isMongoId().withMessage("Invalid delivery id"),
  body("notes")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Notes must be up to 500 characters"),
];

const recordPayment = [
  param("id").isMongoId().withMessage("Invalid delivery id"),
  body("status")
    .isString()
    .isIn(Object.values(PAYMENT_STATUS))
    .withMessage("status must be one of: " + Object.values(PAYMENT_STATUS).join(", ")),
  body("notes")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Notes must be up to 500 characters"),
];

const listPayments = [
  query("page").optional().isInt({ min: 1 }),
  query("limit").optional().isInt({ min: 1, max: 100 }),
  query("paymentStatus").optional().isString(),
  query("from").optional().isISO8601(),
  query("to").optional().isISO8601(),
];

module.exports = { confirmDelivery, recordPayment, listPayments };