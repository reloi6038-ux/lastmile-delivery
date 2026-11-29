// src/routes/reviewRoutes.js
const express = require("express");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const validate = require("../middleware/validate");
const reviewController = require("../controllers/reviewController");
const reviewValidator = require("../validators/reviewValidator");
const { ROLES } = require("../constants/roles");

const router = express.Router();
router.use(authenticate);

router.post(
  "/",
  authorize(ROLES.VENDOR),
  validate(reviewValidator.createReview),
  reviewController.create
);

router.get(
  "/",
  authorize(ROLES.VENDOR, ROLES.RIDER, ROLES.ADMIN),
  validate(reviewValidator.listReviews),
  reviewController.list
);

module.exports = router;