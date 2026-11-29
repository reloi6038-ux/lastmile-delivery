// src/routes/admin/adminUserRoutes.js
// PHASE 23 will register routes on this router.

const express = require("express");

const router = express.Router();

router.use((req, res) => {
  res.status(501).json({
    success: false,
    message: "Endpoint not yet implemented (Phase 23).",
  });
});

module.exports = router;