// src/services/assignmentService.js
// Assign/reassign riders, list available riders, compute workloads.
// Enforces every invariant defined in Phase 12 Section A.1.

const AppError = require("../utils/AppError");
const {
  User,
  RiderProfile,
  DeliveryRequest,
} = require("../models");
const {
  DELIVERY_STATUS,
  RIDER_VERIFICATION,
  RIDER_AVAILABILITY,
  USER_STATUS,
  NOTIFICATION_TYPE,
} = require("../constants/status");
const { ROLES } = require("../constants/roles");
const statusService = require("./statusService");
const auditService = require("./auditService");
const notificationService = require("./notificationService");
const { parsePagination, buildPaginationMeta } = require("../utils/pagination");

const ACTIVE_STATUSES = [
  DELIVERY_STATUS.ASSIGNED,
  DELIVERY_STATUS.ACCEPTED,
  DELIVERY_STATUS.PICKED_UP,
  DELIVERY_STATUS.IN_TRANSIT,
];

/**
 * Loads the rider user + profile and enforces assignment eligibility.
 */
async function loadEligibleRider(riderId) {
  const user = await User.findById(riderId);
  if (!user) throw AppError.notFound("Rider not found");
  if (user.role !== ROLES.RIDER) throw AppError.badRequest("User is not a rider");
  if (user.status !== USER_STATUS.ACTIVE) {
    throw AppError.forbidden("Rider account is " + user.status);
  }

  const profile = await RiderProfile.findOne({ userId: riderId });
  if (!profile) throw AppError.notFound("Rider profile not found");
  if (profile.verificationStatus !== RIDER_VERIFICATION.APPROVED) {
    throw AppError.forbidden(
      "Rider is not approved (status: " + profile.verificationStatus + ")"
    );
  }
  if (profile.availability !== RIDER_AVAILABILITY.AVAILABLE) {
    throw AppError.conflict(
      "Rider is not available (availability: " + profile.availability + ")"
    );
  }

  // Extra safety: even if availability was somehow not updated,
  // ensure the rider has no active delivery.
  const active = await DeliveryRequest.countDocuments({
    assignedRiderId: riderId,
    status: { $in: ACTIVE_STATUSES },
  });
  if (active > 0) {
    throw AppError.conflict("Rider already has an active delivery");
  }

  return { user, profile };
}

/**
 * Assign an available, approved rider to a pending delivery.
 */
async function assignRider({ adminId, deliveryId, riderId, note = "" }) {
  const delivery = await DeliveryRequest.findById(deliveryId);
  if (!delivery) throw AppError.notFound("Delivery not found");
  if (delivery.status !== DELIVERY_STATUS.PENDING) {
    throw AppError.conflict(
      "Only pending deliveries can be assigned (current: " + delivery.status + ")"
    );
  }

  const { user: rider, profile } = await loadEligibleRider(riderId);

  // Transition status.
  await statusService.applyTransition({
    deliveryId,
    nextStatus: DELIVERY_STATUS.ASSIGNED,
    actorUserId: adminId,
    actorRole: "admin",
    note: "Rider assigned: " + rider.fullName + (note ? " — " + note : ""),
    metadata: { riderId: riderId.toString() },
  });

  // Update delivery with assignment history + current rider.
  delivery.assignedRiderId = rider._id;
  delivery.assignmentHistory = delivery.assignmentHistory || [];
  delivery.assignmentHistory.push({
    riderId: rider._id,
    assignedBy: adminId,
    assignedAt: new Date(),
    unassignedAt: null,
    reason: "initial",
    note,
  });
  await delivery.save();

  // Rider is no longer "available" — flips to on_delivery.
  profile.availability = RIDER_AVAILABILITY.ON_DELIVERY;
  await profile.save();

  // Notifications.
  await notificationService.createNotification({
    userId: rider._id,
    type: NOTIFICATION_TYPE.RIDER_ASSIGNED,
    title: "New delivery assignment",
    message:
      "You have been assigned delivery " +
      delivery.trackingReference +
      ". Await details and accept when ready.",
    relatedEntity: { kind: "delivery", id: delivery._id },
    link: "/rider/deliveries/" + delivery._id.toString(),
  });

  await notificationService.createNotification({
    userId: delivery.vendorId,
    type: NOTIFICATION_TYPE.RIDER_ASSIGNED,
    title: "Rider assigned",
    message:
      "Delivery " +
      delivery.trackingReference +
      " has been assigned to " +
      rider.fullName +
      ".",
    relatedEntity: { kind: "delivery", id: delivery._id },
    link: "/vendor/deliveries/" + delivery._id.toString(),
  });

  auditService.log({
    actorUserId: adminId,
    actorRole: "admin",
    action: "delivery.assign_rider",
    entity: { kind: "delivery", id: delivery._id },
    description: "Assigned rider " + rider.fullName + " to " + delivery.trackingReference,
    metadata: { riderId: riderId.toString() },
  });

  return delivery.toJSON();
}

/**
 * Reassign an already-assigned delivery to a different rider.
 */
async function reassignRider({ adminId, deliveryId, riderId, note = "" }) {
  const delivery = await DeliveryRequest.findById(deliveryId);
  if (!delivery) throw AppError.notFound("Delivery not found");
  if (delivery.status !== DELIVERY_STATUS.ASSIGNED) {
    throw AppError.conflict(
      "Only deliveries in 'assigned' status can be reassigned (current: " +
        delivery.status +
        ")"
    );
  }
  if (delivery.assignedRiderId && delivery.assignedRiderId.toString() === riderId.toString()) {
    throw AppError.badRequest("New rider is the same as the current rider");
  }

  const previousRiderId = delivery.assignedRiderId;
  if (!previousRiderId) throw AppError.internal("Delivery has no assigned rider");

  const { user: newRider, profile: newProfile } = await loadEligibleRider(riderId);

  // Close the current history entry.
  const history = delivery.assignmentHistory || [];
  const activeEntry = history.find(
    (h) => h.riderId.toString() === previousRiderId.toString() && h.unassignedAt === null
  );
  if (!activeEntry) throw AppError.internal("Active assignment history entry not found");

  activeEntry.unassignedAt = new Date();
  activeEntry.reason = "reassignment";
  activeEntry.note = note;

  // Add new entry.
  history.push({
    riderId: newRider._id,
    assignedBy: adminId,
    assignedAt: new Date(),
    unassignedAt: null,
    reason: "reassignment",
    note,
  });

  delivery.assignedRiderId = newRider._id;
  delivery.assignmentHistory = history;

  // Record activity (no status change: still "assigned").
  await delivery.save();
  await statusService.applyTransition({
    deliveryId,
    nextStatus: DELIVERY_STATUS.ASSIGNED,
    actorUserId: adminId,
    actorRole: "admin",
    note: "Reassigned to " + newRider.fullName + (note ? " — " + note : ""),
    metadata: {
      previousRiderId: previousRiderId.toString(),
      riderId: newRider._id.toString(),
    },
  });

  // Restore previous rider availability if still approved and not suspended.
  const prevProfile = await RiderProfile.findOne({ userId: previousRiderId });
  if (
    prevProfile &&
    prevProfile.verificationStatus === RIDER_VERIFICATION.APPROVED &&
    prevProfile.availability === RIDER_AVAILABILITY.ON_DELIVERY
  ) {
    prevProfile.availability = RIDER_AVAILABILITY.AVAILABLE;
    await prevProfile.save();
  }

  // Mark new rider as on_delivery.
  newProfile.availability = RIDER_AVAILABILITY.ON_DELIVERY;
  await newProfile.save();

  // Notifications.
  await notificationService.createNotification({
    userId: newRider._id,
    type: NOTIFICATION_TYPE.RIDER_ASSIGNED,
    title: "New delivery assignment",
    message:
      "You have been assigned delivery " + delivery.trackingReference + ".",
    relatedEntity: { kind: "delivery", id: delivery._id },
    link: "/rider/deliveries/" + delivery._id.toString(),
  });

  await notificationService.createNotification({
    userId: previousRiderId,
    type: NOTIFICATION_TYPE.RIDER_ASSIGNED,
    title: "Assignment removed",
    message:
      "Delivery " +
      delivery.trackingReference +
      " has been reassigned to another rider.",
    relatedEntity: { kind: "delivery", id: delivery._id },
  });

  await notificationService.createNotification({
    userId: delivery.vendorId,
    type: NOTIFICATION_TYPE.RIDER_ASSIGNED,
    title: "Rider reassigned",
    message:
      "Delivery " +
      delivery.trackingReference +
      " has been reassigned to " +
      newRider.fullName +
      ".",
    relatedEntity: { kind: "delivery", id: delivery._id },
    link: "/vendor/deliveries/" + delivery._id.toString(),
  });

  return delivery.toJSON();
}

/**
 * Lists approved+available riders with workload, sorted by workload asc.
 */
async function listAvailableRiders(query = {}) {
  const { page, limit, skip } = parsePagination(query);

  const profiles = await RiderProfile.find({
    verificationStatus: RIDER_VERIFICATION.APPROVED,
    availability: RIDER_AVAILABILITY.AVAILABLE,
  });

  const riderUserIds = profiles.map((p) => p.userId);
  const users = await User.find({
    _id: { $in: riderUserIds },
    status: USER_STATUS.ACTIVE,
  });

  // Compute workload per rider.
  const workloadAgg = await DeliveryRequest.aggregate([
    {
      $match: {
        assignedRiderId: { $in: riderUserIds },
        status: { $in: ACTIVE_STATUSES },
      },
    },
    { $group: { _id: "$assignedRiderId", count: { $sum: 1 } } },
  ]);
  const workloadMap = new Map(workloadAgg.map((w) => [w._id.toString(), w.count]));

  const items = users
    .map((u) => {
      const profile = profiles.find((p) => p.userId.toString() === u._id.toString());
      if (!profile) return null;
      const workload = workloadMap.get(u._id.toString()) || 0;
      return {
        user: u.toJSON(),
        riderProfile: profile.toJSON(),
        workload,
        performanceScore: profile.stats ? profile.stats.averageRating || 0 : 0,
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (a.workload !== b.workload) return a.workload - b.workload;
      return (b.performanceScore || 0) - (a.performanceScore || 0);
    });

  const total = items.length;
  const paged = items.slice(skip, skip + limit);

  return { items: paged, meta: buildPaginationMeta({ page, limit, total }) };
}

/**
 * Counts active deliveries for a rider.
 */
async function getRiderWorkload(riderId) {
  const count = await DeliveryRequest.countDocuments({
    assignedRiderId: riderId,
    status: { $in: ACTIVE_STATUSES },
  });
  return { riderId, workload: count };
}

/**
 * Lists pending deliveries awaiting assignment.
 */
async function listPendingDeliveries(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { status: DELIVERY_STATUS.PENDING };

  const [items, total] = await Promise.all([
    DeliveryRequest.find(filter).sort({ createdAt: 1 }).skip(skip).limit(limit),
    DeliveryRequest.countDocuments(filter),
  ]);

  return {
    items: items.map((d) => d.toJSON()),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

module.exports = {
  assignRider,
  reassignRider,
  listAvailableRiders,
  getRiderWorkload,
  listPendingDeliveries,
};