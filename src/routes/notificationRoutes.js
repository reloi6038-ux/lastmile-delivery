// src/routes/notificationRoutes.js
const express = require("express");
const authenticate = require("../middleware/authenticate");
const notificationController = require("../controllers/notificationController");
const { param } = require("express-validator");
const validate = require("../middleware/validate");

const router = express.Router();
router.use(authenticate);

router.get("/", notificationController.list);
router.get("/count", notificationController.count);
router.patch(
  "/:id/read",
  validate([param("id").isMongoId().withMessage("Invalid notification id")]),
  notificationController.markRead,
);
router.patch("/read-all", notificationController.markAllRead);

module.exports = router;
