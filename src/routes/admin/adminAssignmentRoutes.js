// src/routes/admin/adminAssignmentRoutes.js
// Admin assignment routes. Gated by authenticate + authorize(ADMIN).

const express = require("express");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");
const validate = require("../../middleware/validate");
const adminAssignmentController = require("../../controllers/admin/adminAssignmentController");
const adminValidator = require("../../validators/adminValidator");
const { ROLES } = require("../../constants/roles");

const router = express.Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get("/pending", adminAssignmentController.listPending);
router.get("/available-riders", adminAssignmentController.listAvailableRiders);
router.get(
  "/riders/:riderId/workload",
  validate(adminValidator.riderIdParam),
  adminAssignmentController.getWorkload
);

router.post(
  "/:deliveryId/assign",
  validate(adminValidator.assignRider),
  adminAssignmentController.assign
);

router.post(
  "/:deliveryId/reassign",
  validate(adminValidator.reassignRider),
  adminAssignmentController.reassign
);

module.exports = router;