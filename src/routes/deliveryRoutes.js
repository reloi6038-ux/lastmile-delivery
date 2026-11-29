// src/routes/deliveryRoutes.js
// Delivery routes. All endpoints require authentication.

const express = require("express");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const validate = require("../middleware/validate");
const deliveryController = require("../controllers/deliveryController");
const statusController = require("../controllers/statusController");
const confirmationController = require("../controllers/confirmationController");
const deliveryValidator = require("../validators/deliveryValidator");
const statusValidator = require("../validators/statusValidator");
const confirmationValidator = require("../validators/confirmationValidator");
const { ROLES } = require("../constants/roles");

const router = express.Router();

router.use(authenticate);

router.post(
  "/",
  authorize(ROLES.VENDOR),
  validate(deliveryValidator.createDelivery),
  deliveryController.create
);

router.get(
  "/",
  authorize(ROLES.VENDOR, ROLES.RIDER, ROLES.ADMIN),
  validate(deliveryValidator.listDeliveries),
  deliveryController.list
);

router.get(
  "/:id",
  authorize(ROLES.VENDOR, ROLES.RIDER, ROLES.ADMIN),
  validate(deliveryValidator.deliveryIdParam),
  deliveryController.getOne
);

router.get(
  "/:id/timeline",
  authorize(ROLES.VENDOR, ROLES.RIDER, ROLES.ADMIN),
  validate(statusValidator.deliveryIdParam),
  statusController.getTimeline
);

router.get(
  "/:id/recipient-code",
  authorize(ROLES.VENDOR),
  validate(statusValidator.deliveryIdParam),
  statusController.getRecipientCode
);

router.patch(
  "/:id/status",
  authorize(ROLES.RIDER),
  validate(statusValidator.updateStatus),
  statusController.updateStatus
);

router.patch(
  "/:id/confirm",
  authorize(ROLES.VENDOR),
  validate(confirmationValidator.confirmDelivery),
  confirmationController.confirm
);

router.patch(
  "/:id/payment",
  authorize(ROLES.VENDOR),
  validate(confirmationValidator.recordPayment),
  confirmationController.recordPayment
);

router.patch(
  "/:id/cancel",
  authorize(ROLES.VENDOR, ROLES.ADMIN),
  validate(deliveryValidator.cancelDelivery),
  deliveryController.cancel
);

module.exports = router;