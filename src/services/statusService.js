// src/services/statusService.js
// Delivery status transition engine + timeline reader.
// Phase 12 implemented pending <-> assigned.
// Phase 13 uses it for every rider-driven transition.

const AppError = require("../utils/AppError");
const {
  DeliveryRequest,
  DeliveryActivity,
  RiderProfile,
} = require("../models");
const {
  DELIVERY_STATUS,
  DELIVERY_TRANSITIONS,
  DELIVERY_TRANSITION_ACTORS,
  RIDER_AVAILABILITY,
  RIDER_VERIFICATION,
} = require("../constants/status");
const { ROLES } = require("../constants/roles");

/**
 * Returns the allowed next statuses from current.
 */
function allowedNext(current) {
  return DELIVERY_TRANSITIONS[current] || [];
}

/**
 * Asserts a transition is valid for the given actor role.
 */
function assertTransition(current, next, actorRole) {
  if (!DELIVERY_TRANSITIONS[current]) {
    throw AppError.badRequest("Unknown current status: " + current);
  }
  if (!DELIVERY_TRANSITIONS[current].includes(next)) {
    throw AppError.badRequest("Invalid transition: " + current + " → " + next);
  }
  const allowedActors = DELIVERY_TRANSITION_ACTORS[next] || [];
  if (!allowedActors.includes(actorRole)) {
    throw AppError.forbidden(
      "Role '" + actorRole + "' cannot perform transition to '" + next + "'"
    );
  }
}

/**
 * Applies a status transition and writes a DeliveryActivity.
 * Also handles rider availability side effects on terminal transitions.
 */
async function applyTransition({
  deliveryId,
  nextStatus,
  actorUserId,
  actorRole,
  note = "",
  metadata = {},
}) {
  const delivery = await DeliveryRequest.findById(deliveryId);
  if (!delivery) throw AppError.notFound("Delivery not found");

  const previous = delivery.status;
  assertTransition(previous, nextStatus, actorRole);

  delivery.status = nextStatus;
  delivery.statusTimestamps = delivery.statusTimestamps || {};

  const timestampKeyByStatus = {
    assigned: "assignedAt",
    accepted: "acceptedAt",
    picked_up: "pickedUpAt",
    in_transit: "inTransitAt",
    delivered: "deliveredAt",
    failed: "failedAt",
    cancelled: "cancelledAt",
  };
  const key = timestampKeyByStatus[nextStatus];
  if (key) delivery.statusTimestamps[key] = new Date();

  await delivery.save();

  await DeliveryActivity.create({
    deliveryRequestId: delivery._id,
    actorUserId,
    actorRole,
    status: nextStatus,
    previousStatus: previous,
    note,
    metadata,
  });

  // Terminal statuses restore rider availability.
  const terminal = [
    DELIVERY_STATUS.DELIVERED,
    DELIVERY_STATUS.FAILED,
    DELIVERY_STATUS.CANCELLED,
  ];
  if (terminal.includes(nextStatus) && delivery.assignedRiderId) {
    const profile = await RiderProfile.findOne({ userId: delivery.assignedRiderId });
    if (
      profile &&
      profile.verificationStatus === RIDER_VERIFICATION.APPROVED &&
      profile.availability === RIDER_AVAILABILITY.ON_DELIVERY
    ) {
      profile.availability = RIDER_AVAILABILITY.AVAILABLE;
      await profile.save();
    }
  }

  return delivery;
}

/**
 * Returns the chronological activity log for a delivery.
 * Enforces access by role.
 */
async function getTimeline(deliveryId, requester) {
  const delivery = await DeliveryRequest.findById(deliveryId);
  if (!delivery) throw AppError.notFound("Delivery not found");

  if (requester.role === ROLES.VENDOR) {
    if (delivery.vendorId.toString() !== requester._id.toString()) {
      throw AppError.forbidden("You do not have access to this delivery");
    }
  } else if (requester.role === ROLES.RIDER) {
    if (
      !delivery.assignedRiderId ||
      delivery.assignedRiderId.toString() !== requester._id.toString()
    ) {
      throw AppError.forbidden("You do not have access to this delivery");
    }
  } else if (requester.role !== ROLES.ADMIN) {
    throw AppError.forbidden("You do not have access to this delivery");
  }

  const events = await DeliveryActivity.find({ deliveryRequestId: deliveryId })
    .sort({ createdAt: 1 })
    .select("-__v -metadata");

  return {
    deliveryId: delivery._id.toString(),
    trackingReference: delivery.trackingReference,
    currentStatus: delivery.status,
    events: events.map((e) => e.toJSON()),
  };
}

module.exports = {
  allowedNext,
  assertTransition,
  applyTransition,
  getTimeline,
};