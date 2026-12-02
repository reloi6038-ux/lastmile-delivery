// src/routes/admin/adminUserRoutes.js
const express = require("express");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");
const adminUserController = require("../../controllers/admin/adminUserController");
const { ROLES } = require("../../constants/roles");

const router = express.Router();
router.use(authenticate, authorize(ROLES.ADMIN));

router.get("/", adminUserController.list);
router.get("/:id", adminUserController.getOne);
router.patch("/:id/status", adminUserController.patchStatus);

module.exports = router;