// src/routes/admin/adminSettingsRoutes.js
const express = require("express");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");
const adminSettingsController = require("../../controllers/admin/adminSettingsController");
const { ROLES } = require("../../constants/roles");

const router = express.Router();
router.use(authenticate, authorize(ROLES.ADMIN));

router.get("/", adminSettingsController.get);
router.patch("/", adminSettingsController.update);

module.exports = router;