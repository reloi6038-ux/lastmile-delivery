// src/routes/trackingRoutes.js
// Public tracking routes. No authentication.
// Rate limiter is applied at the /tracking mount in routes/index.js.

const express = require("express");
const trackingController = require("../controllers/trackingController");

const router = express.Router();

router.get("/:reference", trackingController.track);

module.exports = router;
