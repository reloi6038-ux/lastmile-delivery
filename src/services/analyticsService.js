// src/services/analyticsService.js
// Aggregation pipelines for dashboards.
// All returns use real data — zeroed when empty, never fabricated.

const {
  User,
  RiderProfile,
  DeliveryRequest,
  Dispute,
} = require("../models");
const { DELIVERY_STATUS, RIDER_VERIFICATION } = require("../constants/status");
const { ROLES } = require("../constants/roles");

const STATUS_KEYS = Object.values(DELIVERY_STATUS);

function monthRange(months) {
  // Returns ["2026-06", "2026-07", ..., "2026-11"] ending at current month.
  const out = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    out.push(y + "-" + m);
  }
  return out;
}

function fillTrend(monthsBack, aggRows) {
  const months = monthRange(monthsBack);
  const map = new Map();
  for (const row of aggRows) {
    map.set(row._id, row);
  }
  return months.map((month) => {
    const row = map.get(month) || {};
    return {
      month,
      created: row.created || 0,
      delivered: row.delivered || 0,
      failed: row.failed || 0,
      cancelled: row.cancelled || 0,
    };
  });
}

/**
 * Admin overview: every KPI the admin dashboard needs.
 */
async function getAdminOverview() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    userAgg,
    deliveryAgg,
    riderAgg,
    disputeAgg,
    last30Agg,
    newUsers30,
    monthlyAgg,
  ] = await Promise.all([
    User.aggregate([
      { $group: { _id: { role: "$role", status: "$status" }, count: { $sum: 1 } } },
    ]),
    DeliveryRequest.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    RiderProfile.aggregate([
      { $group: { _id: "$verificationStatus", count: { $sum: 1 } } },
    ]),
    Dispute.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    DeliveryRequest.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: null,
          created: { $sum: 1 },
          delivered: {
            $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.DELIVERED] }, 1, 0] },
          },
        },
      },
    ]),
    User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
    DeliveryRequest.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000) } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          created: { $sum: 1 },
          delivered: {
            $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.DELIVERED] }, 1, 0] },
          },
          failed: {
            $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.FAILED] }, 1, 0] },
          },
          cancelled: {
            $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.CANCELLED] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  // ---- Users ----
  const users = { total: 0, vendors: 0, riders: 0, admins: 0, active: 0, suspended: 0 };
  for (const row of userAgg) {
    const role = row._id.role;
    const status = row._id.status;
    users.total += row.count;
    if (role === ROLES.VENDOR) users.vendors += row.count;
    else if (role === ROLES.RIDER) users.riders += row.count;
    else if (role === ROLES.ADMIN) users.admins += row.count;
    if (status === "active") users.active += row.count;
    else if (status === "suspended") users.suspended += row.count;
  }

  // ---- Deliveries ----
  const deliveryCounts = {};
  for (const k of STATUS_KEYS) deliveryCounts[k] = 0;
  let totalDeliveries = 0;
  for (const row of deliveryAgg) {
    if (deliveryCounts[row._id] !== undefined) deliveryCounts[row._id] = row.count;
    totalDeliveries += row.count;
  }
  const completed = deliveryCounts[DELIVERY_STATUS.DELIVERED] || 0;
  const finished = completed + (deliveryCounts[DELIVERY_STATUS.FAILED] || 0) + (deliveryCounts[DELIVERY_STATUS.CANCELLED] || 0);

  // ---- Riders ----
  const riders = {
    pendingVerification: 0,
    approved: 0,
    rejected: 0,
    available: 0,
    onDelivery: 0,
  };
  for (const row of riderAgg) {
    if (row._id === RIDER_VERIFICATION.PENDING) riders.pendingVerification = row.count;
    else if (row._id === RIDER_VERIFICATION.APPROVED) riders.approved = row.count;
    else if (row._id === RIDER_VERIFICATION.REJECTED) riders.rejected = row.count;
  }
  const [available, onDelivery] = await Promise.all([
    RiderProfile.countDocuments({ verificationStatus: RIDER_VERIFICATION.APPROVED, availability: "available" }),
    RiderProfile.countDocuments({ verificationStatus: RIDER_VERIFICATION.APPROVED, availability: "on_delivery" }),
  ]);
  riders.available = available;
  riders.onDelivery = onDelivery;

  // ---- Disputes ----
  const disputes = { open: 0, underReview: 0, resolved: 0, rejected: 0 };
  for (const row of disputeAgg) {
    if (row._id === "open") disputes.open = row.count;
    else if (row._id === "under_review") disputes.underReview = row.count;
    else if (row._id === "resolved") disputes.resolved = row.count;
    else if (row._id === "rejected") disputes.rejected = row.count;
  }

  const last30 = (last30Agg[0]) || { created: 0, delivered: 0 };

  return {
    users,
    deliveries: {
      total: totalDeliveries,
      byStatus: deliveryCounts,
      completionRate: finished > 0 ? Number(((completed / finished) * 100).toFixed(1)) : 0,
    },
    riders,
    disputes,
    last30Days: {
      deliveriesCreated: last30.created || 0,
      deliveriesDelivered: last30.delivered || 0,
      newUsers: newUsers30 || 0,
    },
    monthlyTrend: fillTrend(6, monthlyAgg),
  };
}

/**
 * Admin trends (12 months).
 */
async function getAdminTrends({ months = 12 } = {}) {
  const since = new Date(Date.now() - months * 30 * 24 * 60 * 60 * 1000);
  const agg = await DeliveryRequest.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
        created: { $sum: 1 },
        delivered: { $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.DELIVERED] }, 1, 0] } },
        failed: { $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.FAILED] }, 1, 0] } },
        cancelled: { $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.CANCELLED] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  return { monthlyTrend: fillTrend(months, agg) };
}

/**
 * Vendor trends (12 months).
 */
async function getVendorTrends(vendorId, { months = 12 } = {}) {
  const since = new Date(Date.now() - months * 30 * 24 * 60 * 60 * 1000);
  const agg = await DeliveryRequest.aggregate([
    { $match: { vendorId, createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
        created: { $sum: 1 },
        delivered: { $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.DELIVERED] }, 1, 0] } },
        failed: { $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.FAILED] }, 1, 0] } },
        cancelled: { $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.CANCELLED] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  return { monthlyTrend: fillTrend(months, agg) };
}

/**
 * Rider trends (12 months).
 */
async function getRiderTrends(riderId, { months = 12 } = {}) {
  const since = new Date(Date.now() - months * 30 * 24 * 60 * 60 * 1000);
  const agg = await DeliveryRequest.aggregate([
    { $match: { assignedRiderId: riderId, createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
        created: { $sum: 1 },
        delivered: { $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.DELIVERED] }, 1, 0] } },
        failed: { $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.FAILED] }, 1, 0] } },
        cancelled: { $sum: { $cond: [{ $eq: ["$status", DELIVERY_STATUS.CANCELLED] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  return { monthlyTrend: fillTrend(months, agg) };
}

module.exports = {
  getAdminOverview,
  getAdminTrends,
  getVendorTrends,
  getRiderTrends,
};