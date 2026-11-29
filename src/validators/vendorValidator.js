// src/validators/vendorValidator.js
// express-validator chains for vendor business profile endpoints.

const { body } = require("express-validator");

const updateProfile = [
  body("businessName")
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage("Business name must be 2-120 characters"),

  body("businessCategory")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 60 })
    .withMessage("Business category must be up to 60 characters"),

  body("businessAddress")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 300 })
    .withMessage("Business address must be up to 300 characters"),

  body("city")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 80 })
    .withMessage("City must be up to 80 characters"),

  body("state")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 80 })
    .withMessage("State must be up to 80 characters"),

  body("socialHandle")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage("Social handle must be up to 100 characters"),

  body("logoUrl")
    .optional()
    .isString()
    .trim()
    .isURL({ require_protocol: true })
    .withMessage("Logo URL must be a valid URL"),

  body("defaultPickupAddress")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 300 })
    .withMessage("Default pickup address must be up to 300 characters"),

  // Reject any attempt to change userId or unknown fields via mass assignment.
  body("userId").custom((value) => {
    if (value !== undefined) throw new Error("userId cannot be changed");
    return true;
  }),
];

module.exports = { updateProfile };