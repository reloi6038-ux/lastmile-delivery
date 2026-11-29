// src/controllers/admin/adminAuditController.js
const asyncHandler = require("../../utils/asyncHandler");
const apiResponse = require("../../utils/apiResponse");
const auditService = require("../../services/auditService");

const list = asyncHandler(async (req, res) => {
  const result = await auditService.list(req.query);
  return apiResponse.success(res, { message: "Audit logs", data: result.items, meta: result.meta });
});

module.exports = { list };