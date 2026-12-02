// src/controllers/admin/adminUserController.js
// Admin user management: list (all roles), get one, change status.

const asyncHandler = require("../../utils/asyncHandler");
const apiResponse = require("../../utils/apiResponse");
const { User, VendorProfile, RiderProfile, DeliveryRequest } = require("../../models");
const { ROLES } = require("../../constants/roles");
const { USER_STATUS } = require("../../constants/status");
const { parsePagination, buildPaginationMeta } = require("../../utils/pagination");
const AppError = require("../../utils/AppError");

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};

  if (req.query.role) filter.role = req.query.role;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const s = String(req.query.search).trim();
    if (s) {
      filter.$or = [
        { email: { $regex: s, $options: "i" } },
        { fullName: { $regex: s, $options: "i" } },
      ];
    }
  }

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return apiResponse.success(res, {
    message: "Users",
    data: items.map((u) => u.toJSON()),
    meta: buildPaginationMeta({ page, limit, total }),
  });
});

const getOne = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw AppError.notFound("User not found");

  let vendorProfile = null;
  let riderProfile = null;
  let deliveryCount = 0;

  if (user.role === ROLES.VENDOR) {
    vendorProfile = await VendorProfile.findOne({ userId: user._id });
    deliveryCount = await DeliveryRequest.countDocuments({ vendorId: user._id });
  } else if (user.role === ROLES.RIDER) {
    riderProfile = await RiderProfile.findOne({ userId: user._id });
    deliveryCount = await DeliveryRequest.countDocuments({ assignedRiderId: user._id });
  }

  return apiResponse.success(res, {
    message: "User",
    data: {
      user: user.toJSON(),
      vendorProfile: vendorProfile ? vendorProfile.toJSON() : null,
      riderProfile: riderProfile ? riderProfile.toJSON() : null,
      deliveryCount,
    },
  });
});

const patchStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["active", "suspended", "deactivated"].includes(status)) {
    throw AppError.badRequest("Invalid status. Use active, suspended, or deactivated.");
  }

  const user = await User.findById(req.params.id);
  if (!user) throw AppError.notFound("User not found");

  if (user.role === ROLES.ADMIN) {
    throw AppError.forbidden("Cannot change admin account status");
  }

  user.status = status;
  await user.save();

  return apiResponse.success(res, { message: "User status updated", data: user.toJSON() });
});

module.exports = { list, getOne, patchStatus };