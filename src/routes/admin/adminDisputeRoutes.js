// src/routes/admin/adminDisputeRoutes.js
const express = require("express");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");
const validate = require("../../middleware/validate");
const adminDisputeController = require("../../controllers/admin/adminDisputeController");
const disputeValidator = require("../../validators/disputeValidator");
const { ROLES } = require("../../constants/roles");

const router = express.Router();
router.use(authenticate, authorize(ROLES.ADMIN));

router.get("/", adminDisputeController.list);
router.patch("/:id/resolve", validate(disputeValidator.resolveDispute), adminDisputeController.resolve);

module.exports = router;