// src/routes/disputeRoutes.js
const express = require("express");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const validate = require("../middleware/validate");
const disputeController = require("../controllers/disputeController");
const disputeValidator = require("../validators/disputeValidator");
const { ROLES } = require("../constants/roles");

const router = express.Router();
router.use(authenticate);

router.post("/", authorize(ROLES.VENDOR), validate(disputeValidator.createDispute), disputeController.create);
router.get("/", authorize(ROLES.VENDOR), disputeController.list);

module.exports = router;