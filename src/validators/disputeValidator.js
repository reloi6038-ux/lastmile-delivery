// src/validators/disputeValidator.js
const { body, param } = require("express-validator");

const createDispute = [
  body("deliveryId").isMongoId().withMessage("Valid deliveryId is required"),
  body("category").isString().withMessage("Category is required"),
  body("description").isString().trim().isLength({ min: 5, max: 1000 }).withMessage("Description must be 5-1000 characters"),
];

const resolveDispute = [
  param("id").isMongoId().withMessage("Invalid dispute id"),
  body("status").isString().isIn(["resolved", "rejected", "under_review"]).withMessage("status must be resolved, rejected, or under_review"),
  body("resolutionNotes").optional().isString().trim().isLength({ max: 1000 }).withMessage("Resolution notes must be up to 1000 characters"),
];

module.exports = { createDispute, resolveDispute };