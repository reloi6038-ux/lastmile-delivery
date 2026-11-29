// src/routes/admin/adminRiderRoutes.js
// Admin routes for rider verification. Gated by authenticate + authorize(ADMIN).

const express = require("express");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");
const validate = require("../../middleware/validate");
const adminRiderController = require("../../controllers/admin/adminRiderController");
const riderValidator = require("../../validators/riderValidator");
const { ROLES } = require("../../constants/roles");

const router = express.Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get("/", adminRiderController.list);
router.get("/pending", adminRiderController.listPending);

router.patch(
  "/:id/verify",
  validate(riderValidator.riderIdParam),
  validate(riderValidator.verifyRider),
  adminRiderController.verify
);

router.patch(
  "/:id/suspend",
  validate(riderValidator.riderIdParam),
  adminRiderController.suspend
);

module.exports = router;