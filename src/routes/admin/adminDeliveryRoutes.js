// src/routes/admin/adminDeliveryRoutes.js
const express = require("express");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");
const validate = require("../../middleware/validate");
const adminDeliveryController = require("../../controllers/admin/adminDeliveryController");
const deliveryValidator = require("../../validators/deliveryValidator");
const { exportLimiter } = require("../../middleware/rateLimiters");
const { ROLES } = require("../../constants/roles");

const router = express.Router();
router.use(authenticate, authorize(ROLES.ADMIN));

router.get(
  "/export.csv",
  exportLimiter,
  validate(deliveryValidator.listDeliveries),
  adminDeliveryController.exportCsv
);

router.get(
  "/",
  validate(deliveryValidator.listDeliveries),
  adminDeliveryController.list
);

router.get(
  "/:id",
  validate(deliveryValidator.deliveryIdParam),
  adminDeliveryController.getOne
);

module.exports = router;