// src/routes/authRoutes.js
// Authentication routes. Rate-limited at the /auth/* mount point.

const express = require("express");
const validate = require("../middleware/validate");
const authController = require("../controllers/authController");
const authValidator = require("../validators/authValidator");
const authenticate = require("../middleware/authenticate");

const router = express.Router();

router.post(
  "/register/vendor",
  validate(authValidator.registerVendor),
  authController.registerVendor
);

router.post(
  "/register/rider",
  validate(authValidator.registerRider),
  authController.registerRider
);

router.post("/login", validate(authValidator.login), authController.login);

router.post("/refresh", authController.refresh);

router.post("/logout", authController.logout);

router.post(
  "/forgot-password",
  validate(authValidator.forgotPassword),
  authController.forgotPassword
);

router.post(
  "/reset-password",
  validate(authValidator.resetPassword),
  authController.resetPassword
);

router.patch(
  "/change-password",
  authenticate,
  validate(authValidator.changePassword),
  authController.changePassword
);

module.exports = router;