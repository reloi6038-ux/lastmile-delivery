// src/routes/userRoutes.js
// User profile routes. All endpoints require authentication.

const express = require("express");
const authenticate = require("../middleware/authenticate");
const validate = require("../middleware/validate");
const userController = require("../controllers/userController");
const userValidator = require("../validators/userValidator");

const router = express.Router();

router.get("/me", authenticate, userController.getMe);

router.patch(
  "/me",
  authenticate,
  validate(userValidator.updateMe),
  userController.updateMe,
);

router.patch(
  "/me/notifications",
  authenticate,
  userController.updateNotifications,
);

router.delete("/me", authenticate, userController.deactivateMe);

module.exports = router;
