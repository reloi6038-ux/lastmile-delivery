// src/validators/reviewValidator.js
const { body, query } = require("express-validator");

const createReview = [
  body("deliveryId").isMongoId().withMessage("Valid deliveryId is required"),
  body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be 1-5"),
  body("feedback")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Feedback must be up to 500 characters"),
];

const listReviews = [
  query("page").optional().isInt({ min: 1 }),
  query("limit").optional().isInt({ min: 1, max: 100 }),
  query("riderId").optional().isMongoId(),
];

module.exports = { createReview, listReviews };