// src/validators/authValidator.js
// express-validator chains for auth endpoints.

const { body } = require("express-validator");

const emailChain = body("email")
  .isEmail()
  .withMessage("Valid email is required")
  .normalizeEmail();

const passwordChain = body("password")
  .isString()
  .isLength({ min: 8, max: 100 })
  .withMessage("Password must be 8-100 characters");

const fullNameChain = body("fullName")
  .isString()
  .trim()
  .isLength({ min: 2, max: 100 })
  .withMessage("Full name must be 2-100 characters");

const phoneChain = body("phone")
  .optional()
  .isString()
  .trim()
  .matches(/^\+?[0-9\s\-()]{7,20}$/)
  .withMessage("Invalid phone number");

const businessNameChain = body("businessName")
  .isString()
  .trim()
  .isLength({ min: 2, max: 120 })
  .withMessage("Business name must be 2-120 characters");

const registerVendor = [
  emailChain,
  passwordChain,
  fullNameChain,
  phoneChain,
  businessNameChain,
];

const registerRider = [emailChain, passwordChain, fullNameChain, phoneChain];

const login = [emailChain, body("password").isString().notEmpty().withMessage("Password required")];

const forgotPassword = [emailChain];

const resetPassword = [
  body("token").isString().isLength({ min: 20 }).withMessage("Token required"),
  body("newPassword")
    .isString()
    .isLength({ min: 8, max: 100 })
    .withMessage("New password must be 8-100 characters"),
];

const changePassword = [
  body("currentPassword").isString().notEmpty().withMessage("Current password required"),
  body("newPassword")
    .isString()
    .isLength({ min: 8, max: 100 })
    .withMessage("New password must be 8-100 characters"),
];

module.exports = {
  registerVendor,
  registerRider,
  login,
  forgotPassword,
  resetPassword,
  changePassword,
};