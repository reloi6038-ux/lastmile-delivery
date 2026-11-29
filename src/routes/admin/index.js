// src/routes/admin/index.js
// Admin API aggregator. Mounts every admin sub-router under /api/v1/admin.

const express = require("express");

const adminUserRoutes = require("./adminUserRoutes");
const adminRiderRoutes = require("./adminRiderRoutes");
const adminDeliveryRoutes = require("./adminDeliveryRoutes");
const adminAssignmentRoutes = require("./adminAssignmentRoutes");
const adminAnalyticsRoutes = require("./adminAnalyticsRoutes");
const adminAuditRoutes = require("./adminAuditRoutes");
const adminSettingsRoutes = require("./adminSettingsRoutes");
const adminDisputeRoutes = require("./adminDisputeRoutes");

const router = express.Router();

router.use("/users", adminUserRoutes);
router.use("/riders", adminRiderRoutes);
router.use("/deliveries", adminDeliveryRoutes);
router.use("/assignments", adminAssignmentRoutes);
router.use("/analytics", adminAnalyticsRoutes);
router.use("/audit-logs", adminAuditRoutes);
router.use("/settings", adminSettingsRoutes);
router.use("/disputes", adminDisputeRoutes);

module.exports = router;