// src/routes/admin/adminAuditRoutes.js
const express = require("express");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");
const adminAuditController = require("../../controllers/admin/adminAuditController");
const { ROLES } = require("../../constants/roles");

const router = express.Router();
router.use(authenticate, authorize(ROLES.ADMIN));

router.get("/", adminAuditController.list);

module.exports = router;