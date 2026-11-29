// src/routes/index.js
// Main API router. Mounts every sub-router under /api/v1.

const express = require("express");

const authRoutes = require("./authRoutes");
const userRoutes = require("./userRoutes");
const vendorRoutes = require("./vendorRoutes");
const riderRoutes = require("./riderRoutes");
const deliveryRoutes = require("./deliveryRoutes");
const trackingRoutes = require("./trackingRoutes");
const notificationRoutes = require("./notificationRoutes");
const reviewRoutes = require("./reviewRoutes");
const disputeRoutes = require("./disputeRoutes");
const adminRoutes = require("./admin");
const { authLimiter, trackingLimiter } = require("../middleware/rateLimiters");

const router = express.Router();

router.use("/auth", authLimiter, authRoutes);
router.use("/users", userRoutes);
router.use("/vendor", vendorRoutes);
router.use("/rider", riderRoutes);
router.use("/deliveries", deliveryRoutes);
router.use("/tracking", trackingLimiter, trackingRoutes);
router.use("/notifications", notificationRoutes);
router.use("/reviews", reviewRoutes);
router.use("/disputes", disputeRoutes);
router.use("/admin", adminRoutes);

module.exports = router;