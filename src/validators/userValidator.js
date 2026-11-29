// src/validators/userValidator.js
// express-validator chains for user profile endpoints.

const { body } = require("express-validator");

const updateMe = [
  body("fullName")
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Full name must be 2-100 characters"),

  body("phone")
    .optional()
    .isString()
    .trim()
    .matches(/^\+?[0-9\s\-()]{7,20}$/)
    .withMessage("Invalid phone number"),

  body("notificationPreferences")
    .optional()
    .isObject()
    .withMessage("notificationPreferences must be an object"),

  body("notificationPreferences.inApp")
    .optional()
    .isBoolean()
    .withMessage("notificationPreferences.inApp must be a boolean"),

  body("notificationPreferences.email")
    .optional()
    .isBoolean()
    .withMessage("notificationPreferences.email must be a boolean"),

  // Reject any attempt to change non-editable fields.
  body("email").custom((value, { req }) => {
    if (value !== undefined && value !== req.user?.email) {
      throw new Error("Email cannot be changed via this endpoint");
    }
    return true;
  }),

  body("role").custom((value) => {
    if (value !== undefined) throw new Error("Role cannot be changed");
    return true;
  }),

  body("status").custom((value) => {
    if (value !== undefined) throw new Error("Status cannot be changed via this endpoint");
    return true;
  }),
];

module.exports = { updateMe };