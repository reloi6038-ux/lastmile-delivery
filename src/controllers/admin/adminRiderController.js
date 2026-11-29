// src/controllers/admin/adminRiderController.js
// Admin endpoints for rider verification and management.

const asyncHandler = require("../../utils/asyncHandler");
const apiResponse = require("../../utils/apiResponse");
const riderService = require("../../services/riderService");
const { parsePagination, buildPaginationMeta } = require("../../utils/pagination");

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const { verificationStatus, status } = req.query;

  const { items, total } = await riderService.listRiders(
    { page, limit, skip },
    { verificationStatus, status }
  );

  return apiResponse.success(res, {
    message: "Riders",
    data: items,
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

const listPending = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const { items, total } = await riderService.listRiders(
    { page, limit, skip },
    { verificationStatus: "pending" }
  );

  return apiResponse.success(res, {
    message: "Pending riders",
    data: items,
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

const verify = asyncHandler(async (req, res) => {
  const data = await riderService.verifyRider(req.user._id, req.params.id, req.body);
  return apiResponse.success(res, { message: "Rider verification updated", data });
});

const suspend = asyncHandler(async (req, res) => {
  const data = await riderService.suspendRider(req.params.id);
  return apiResponse.success(res, { message: "Rider suspended", data });
});

module.exports = { list, listPending, verify, suspend };