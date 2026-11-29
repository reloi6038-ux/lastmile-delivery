// src/services/disputeService.js
const AppError = require("../utils/AppError");
const { Dispute, DeliveryRequest } = require("../models");
const { NOTIFICATION_TYPE } = require("../constants/status");
const { ROLES } = require("../constants/roles");
const notificationService = require("./notificationService");
const auditService = require("./auditService");
const { parsePagination, buildPaginationMeta } = require("../utils/pagination");

const VALID_CATEGORIES = ["late_delivery", "damaged_package", "missing_package", "wrong_address", "payment_issue", "rider_conduct", "other"];

async function createDispute(raisedByUserId, raisedByRole, { deliveryId, category, description }) {
  if (!VALID_CATEGORIES.includes(category)) throw AppError.badRequest("Invalid category");
  const delivery = await DeliveryRequest.findById(deliveryId);
  if (!delivery) throw AppError.notFound("Delivery not found");
  if (delivery.vendorId.toString() !== raisedByUserId.toString()) {
    throw AppError.forbidden("You can only dispute your own deliveries");
  }
  const existing = await Dispute.findOne({
    deliveryId,
    raisedByUserId,
    status: { $in: ["open", "under_review"] },
  });
  if (existing) throw AppError.conflict("You already have an open dispute on this delivery");

  const dispute = await Dispute.create({ deliveryId, raisedByUserId, raisedByRole, category, description });

  const { User } = require("../models");
  const admins = await User.find({ role: ROLES.ADMIN, status: "active" }).select("_id");
  await Promise.all(
    admins.map((admin) =>
      notificationService.createNotification({
        userId: admin._id,
        type: NOTIFICATION_TYPE.DISPUTE_CREATED,
        title: "New dispute raised",
        message: "Delivery " + delivery.trackingReference + " has a new dispute: " + category,
        relatedEntity: { kind: "dispute", id: dispute._id },
        link: "/admin/disputes/" + dispute._id.toString(),
      })
    )
  );

  return dispute.toJSON();
}

async function listDisputes(requester, query) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};
  if (requester.role === ROLES.VENDOR) filter.raisedByUserId = requester._id;
  if (requester.role === ROLES.ADMIN && query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    Dispute.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("raisedByUserId", "fullName email")
      .populate("deliveryId", "trackingReference status"),
    Dispute.countDocuments(filter),
  ]);

  return { items: items.map((d) => d.toJSON()), meta: buildPaginationMeta({ page, limit, total }) };
}

async function resolveDispute(adminUserId, disputeId, { status, resolutionNotes }) {
  if (!["resolved", "rejected", "under_review"].includes(status)) {
    throw AppError.badRequest("status must be resolved, rejected, or under_review");
  }
  const dispute = await Dispute.findById(disputeId).populate("deliveryId", "trackingReference");
  if (!dispute) throw AppError.notFound("Dispute not found");

  dispute.status = status;
  dispute.resolutionNotes = resolutionNotes || "";
  if (status === "resolved" || status === "rejected") {
    dispute.resolvedAt = new Date();
    dispute.resolvedBy = adminUserId;
  }
  await dispute.save();

  if (status === "resolved" || status === "rejected") {
    await notificationService.createNotification({
      userId: dispute.raisedByUserId,
      type: NOTIFICATION_TYPE.DISPUTE_RESOLVED,
      title: "Dispute " + status,
      message: "Your dispute on " + (dispute.deliveryId ? dispute.deliveryId.trackingReference : "a delivery") + " has been " + status + ".",
      relatedEntity: { kind: "dispute", id: dispute._id },
    });
  }

  auditService.log({
    actorUserId: adminUserId,
    actorRole: "admin",
    action: "dispute.resolve",
    entity: { kind: "dispute", id: dispute._id },
    description: "Dispute " + status + (resolutionNotes ? ": " + resolutionNotes : ""),
    metadata: { status },
  });

  return dispute.toJSON();
}

module.exports = { createDispute, listDisputes, resolveDispute, VALID_CATEGORIES };