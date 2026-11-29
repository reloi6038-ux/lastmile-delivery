// src/routes/admin/adminAnalyticsRoutes.js
const express = require("express");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");
const adminAnalyticsController = require("../../controllers/admin/adminAnalyticsController");
const { ROLES } = require("../../constants/roles");

const router = express.Router();
router.use(authenticate, authorize(ROLES.ADMIN));

router.get("/overview", adminAnalyticsController.overview);
router.get("/trends", adminAnalyticsController.trends);

module.exports = router;