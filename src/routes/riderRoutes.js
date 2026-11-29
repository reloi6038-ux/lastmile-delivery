// src/routes/riderRoutes.js
const express = require("express");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const validate = require("../middleware/validate");
const riderController = require("../controllers/riderController");
const riderValidator = require("../validators/riderValidator");
const { uploadSingleImage, uploadSingleDocument } = require("../middleware/upload");
const { ROLES } = require("../constants/roles");

const router = express.Router();
router.use(authenticate, authorize(ROLES.RIDER));

router.get("/profile", riderController.getProfile);
router.patch("/profile", validate(riderValidator.updateProfile), riderController.updateProfile);
router.post("/photo", uploadSingleImage("photo"), riderController.uploadPhoto);
router.post("/documents", uploadSingleDocument("document"), validate(riderValidator.uploadDocument), riderController.uploadDocument);
router.patch("/availability", validate(riderValidator.setAvailability), riderController.setAvailability);
router.get("/stats", riderController.getStats);
router.get("/trends", riderController.getTrends);

module.exports = router;