// src/services/vendorService.js
// Business logic for vendor business profile + dashboard stats.

const AppError = require("../utils/AppError");
const { VendorProfile, DeliveryRequest } = require("../models");
const { DELIVERY_STATUS } = require("../constants/status");
const pick = require("../utils/pick");

const EDITABLE_FIELDS = [
  "businessName",
  "businessCategory",
  "businessAddress",
  "city",
  "state",
  "socialHandle",
  "logoUrl",
  "defaultPickupAddress",
];

/**
 * Returns the vendor's business profile.
 * 404 if the profile does not exist.
 */
async function getProfile(userId) {
  const profile = await VendorProfile.findOne({ userId });
  if (!profile) throw AppError.notFound("Vendor profile not found");
  return profile.toJSON();
}

/**
 * Updates the vendor's business profile.
 * Uses allowlist to prevent mass-assignment.
 */
async function updateProfile(userId, patch) {
  const safe = pick(patch, EDITABLE_FIELDS);

  if (Object.keys(safe).length === 0) {
    throw AppError.badRequest("No editable fields provided");
  }

  const profile = await VendorProfile.findOne({ userId });
  if (!profile) throw AppError.notFound("Vendor profile not found");

  for (const [key, value] of Object.entries(safe)) {
    profile[key] = value;
  }

  await profile.save();
  return profile.toJSON();
}

/**
 * Returns dashboard statistics for a vendor.
 * Uses a single aggregation pipeline with $facet for efficiency.
 */
async function getStats(userId) {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const statusKeys = Object.values(DELIVERY_STATUS);

  const [result] = await DeliveryRequest.aggregate([
    { $match: { vendorId: userId } },
    {
      $facet: {
        byStatus: [
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ],
        totals: [
          {
            $group: {
              _id: null,
              totalDeliveries: { $sum: 1 },
              totalFee: { $sum: "$deliveryFee" },
            },
          },
        ],
        last30Days: [
          { $match: { createdAt: { $gte: thirtyDaysAgo } } },
          {
            $group: {
              _id: null,
              created: { $sum: 1 },
              delivered: {
                $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.DELIVERED] }, 1, 0] },
              },
              failed: {
                $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.FAILED] }, 1, 0] },
              },
            },
          },
        ],
      },
    },
  ]);

  const byStatus = {};
  for (const key of statusKeys) byStatus[key] = 0;

  const rawStatus = result.byStatus || [];
  for (const row of rawStatus) {
    if (byStatus[row._id] !== undefined) byStatus[row._id] = row.count;
  }

  const totals = (result.totals && result.totals[0]) || {
    totalDeliveries: 0,
    totalFee: 0,
  };

  const last30 = (result.last30Days && result.last30Days[0]) || {
    created: 0,
    delivered: 0,
    failed: 0,
  };

  const completed = byStatus[DELIVERY_STATUS.DELIVERED] || 0;
  const finished = completed + (byStatus[DELIVERY_STATUS.FAILED] || 0) + (byStatus[DELIVERY_STATUS.CANCELLED] || 0);

  return {
    totalDeliveries: totals.totalDeliveries || 0,
    byStatus,
    completionRate: finished > 0 ? Number(((completed / finished) * 100).toFixed(1)) : 0,
    averageDeliveryFee:
      totals.totalDeliveries > 0
        ? Number((totals.totalFee / totals.totalDeliveries).toFixed(2))
        : 0,
    totalSpentOnDeliveries: Number((totals.totalFee || 0).toFixed(2)),
    last30Days: {
      created: last30.created || 0,
      delivered: last30.delivered || 0,
      failed: last30.failed || 0,
    },
  };
}

module.exports = { getProfile, updateProfile, getStats, EDITABLE_FIELDS };