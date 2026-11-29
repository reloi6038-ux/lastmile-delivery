// src/routes/vendorRoutes.js
const express = require("express");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const validate = require("../middleware/validate");
const vendorController = require("../controllers/vendorController");
const confirmationController = require("../controllers/confirmationController");
const vendorValidator = require("../validators/vendorValidator");
const confirmationValidator = require("../validators/confirmationValidator");
const deliveryValidator = require("../validators/deliveryValidator");
const { exportLimiter } = require("../middleware/rateLimiters");
const { ROLES } = require("../constants/roles");

const router = express.Router();
router.use(authenticate, authorize(ROLES.VENDOR));

router.get("/profile", vendorController.getProfile);
router.patch("/profile", validate(vendorValidator.updateProfile), vendorController.updateProfile);
router.get("/stats", vendorController.getStats);
router.get("/trends", vendorController.getTrends);
router.get("/payments", validate(confirmationValidator.listPayments), confirmationController.listPayments);
router.get(
  "/deliveries/export.csv",
  exportLimiter,
  validate(deliveryValidator.listDeliveries),
  vendorController.exportCsv
);

module.exports = router;