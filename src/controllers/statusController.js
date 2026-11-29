// src/controllers/statusController.js
// Rider-driven delivery status transitions + timeline.
// Dispatches on req.body.action.

const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const {
  DeliveryRequest,
  DeliveryActivity,
  RiderProfile,
} = require("../models");
const {
  DELIVERY_STATUS,
  RIDER_AVAILABILITY,
  RIDER_VERIFICATION,
  NOTIFICATION_TYPE,
} = require("../constants/status");
const statusService = require("../services/statusService");
const notificationService = require("../services/notificationService");

/**
 * Ensures the requester is the rider currently assigned to the delivery.
 */
async function loadRiderDelivery(deliveryId, riderId) {
  const delivery = await DeliveryRequest.findById(deliveryId).select("+recipientConfirmationCode");
  if (!delivery) throw AppError.notFound("Delivery not found");
  if (!delivery.assignedRiderId || delivery.assignedRiderId.toString() !== riderId.toString()) {
    throw AppError.forbidden("This delivery is not assigned to you");
  }
  return delivery;
}

async function restoreRiderAvailability(riderId) {
  const profile = await RiderProfile.findOne({ userId: riderId });
  if (
    profile &&
    profile.verificationStatus === RIDER_VERIFICATION.APPROVED &&
    profile.availability === RIDER_AVAILABILITY.ON_DELIVERY
  ) {
    profile.availability = RIDER_AVAILABILITY.AVAILABLE;
    await profile.save();
  }
}

/**
 * Rider rejects an assignment (assigned -> pending).
 * Special path — not part of the generic transition graph.
 */
async function rejectAssignment(req, delivery, reason) {
  const riderId = req.user._id;

  // Close active history entry.
  const history = delivery.assignmentHistory || [];
  const activeEntry = history.find(
    (h) => h.riderId.toString() === riderId.toString() && h.unassignedAt === null
  );
  if (activeEntry) {
    activeEntry.unassignedAt = new Date();
    activeEntry.reason = "rejection";
    activeEntry.note = reason;
  }

  const previous = delivery.status;
  delivery.status = DELIVERY_STATUS.PENDING;
  delivery.assignedRiderId = null;
  delivery.assignmentHistory = history;
  await delivery.save();

  await DeliveryActivity.create({
    deliveryRequestId: delivery._id,
    actorUserId: riderId,
    actorRole: "rider",
    status: DELIVERY_STATUS.PENDING,
    previousStatus: previous,
    note: "Rider declined: " + reason,
    metadata: { reason },
  });

  await restoreRiderAvailability(riderId);

  await notificationService.createNotification({
    userId: delivery.vendorId,
    type: NOTIFICATION_TYPE.ASSIGNMENT_REJECTED,
    title: "Rider declined delivery",
    message:
      "The assigned rider declined " +
      delivery.trackingReference +
      ". An administrator will reassign.",
    relatedEntity: { kind: "delivery", id: delivery._id },
  });

  return delivery;
}

/**
 * PATCH /deliveries/:id/status
 */
const updateStatus = asyncHandler(async (req, res) => {
  const { action, reason, code } = req.body;
  const riderId = req.user._id;
  const delivery = await loadRiderDelivery(req.params.id, riderId);

  if (action === "accept") {
    if (delivery.status !== DELIVERY_STATUS.ASSIGNED) {
      throw AppError.badRequest("Only assigned deliveries can be accepted");
    }
    await statusService.applyTransition({
      deliveryId: delivery._id,
      nextStatus: DELIVERY_STATUS.ACCEPTED,
      actorUserId: riderId,
      actorRole: "rider",
      note: "Accepted by rider",
    });
    await notificationService.createNotification({
      userId: delivery.vendorId,
      type: NOTIFICATION_TYPE.ASSIGNMENT_ACCEPTED,
      title: "Rider accepted delivery",
      message:
        "The rider accepted " +
        delivery.trackingReference +
        ". Delivery will proceed shortly.",
      relatedEntity: { kind: "delivery", id: delivery._id },
    });
  } else if (action === "reject") {
    if (delivery.status !== DELIVERY_STATUS.ASSIGNED) {
      throw AppError.badRequest("Only assigned deliveries can be rejected");
    }
    await rejectAssignment(req, delivery, reason);
  } else if (action === "picked_up") {
    if (delivery.status !== DELIVERY_STATUS.ACCEPTED) {
      throw AppError.badRequest("Only accepted deliveries can be marked picked up");
    }
    await statusService.applyTransition({
      deliveryId: delivery._id,
      nextStatus: DELIVERY_STATUS.PICKED_UP,
      actorUserId: riderId,
      actorRole: "rider",
      note: "Package picked up",
    });
    await notificationService.createNotification({
      userId: delivery.vendorId,
      type: NOTIFICATION_TYPE.PICKED_UP,
      title: "Package picked up",
      message: delivery.trackingReference + " has been picked up by the rider.",
      relatedEntity: { kind: "delivery", id: delivery._id },
    });
  } else if (action === "in_transit") {
    if (delivery.status !== DELIVERY_STATUS.PICKED_UP) {
      throw AppError.badRequest("Only picked up deliveries can be marked in transit");
    }
    await statusService.applyTransition({
      deliveryId: delivery._id,
      nextStatus: DELIVERY_STATUS.IN_TRANSIT,
      actorUserId: riderId,
      actorRole: "rider",
      note: "In transit to destination",
    });
    await notificationService.createNotification({
      userId: delivery.vendorId,
      type: NOTIFICATION_TYPE.IN_TRANSIT,
      title: "Delivery in transit",
      message: delivery.trackingReference + " is now in transit.",
      relatedEntity: { kind: "delivery", id: delivery._id },
    });
  } else if (action === "delivered") {
    if (delivery.status !== DELIVERY_STATUS.IN_TRANSIT) {
      throw AppError.badRequest("Only in-transit deliveries can be marked delivered");
    }
    if (!code) throw AppError.badRequest("Confirmation code is required");
    if (code !== delivery.recipientConfirmationCode) {
      throw AppError.badRequest("Invalid confirmation code");
    }
    await statusService.applyTransition({
      deliveryId: delivery._id,
      nextStatus: DELIVERY_STATUS.DELIVERED,
      actorUserId: riderId,
      actorRole: "rider",
      note: "Delivered successfully",
    });
    await notificationService.createNotification({
      userId: delivery.vendorId,
      type: NOTIFICATION_TYPE.DELIVERED,
      title: "Delivery completed",
      message:
        delivery.trackingReference +
        " was delivered. Please confirm and record payment.",
      relatedEntity: { kind: "delivery", id: delivery._id },
      link: "/vendor/deliveries/" + delivery._id.toString(),
    });
  } else if (action === "failed") {
    if (!reason) throw AppError.badRequest("Failure reason is required");
    if (
      ![
        DELIVERY_STATUS.ACCEPTED,
        DELIVERY_STATUS.PICKED_UP,
        DELIVERY_STATUS.IN_TRANSIT,
      ].includes(delivery.status)
    ) {
      throw AppError.badRequest(
        "Delivery cannot be marked failed from status " + delivery.status
      );
    }
    // Store reason on delivery for convenience.
    delivery.failedReason = reason;
    await delivery.save();

    await statusService.applyTransition({
      deliveryId: delivery._id,
      nextStatus: DELIVERY_STATUS.FAILED,
      actorUserId: riderId,
      actorRole: "rider",
      note: "Delivery failed: " + reason,
      metadata: { reason },
    });
    await notificationService.createNotification({
      userId: delivery.vendorId,
      type: NOTIFICATION_TYPE.DELIVERY_FAILED,
      title: "Delivery failed",
      message: delivery.trackingReference + " could not be delivered. Reason: " + reason,
      relatedEntity: { kind: "delivery", id: delivery._id },
    });
  } else {
    throw AppError.badRequest("Unknown action: " + action);
  }

  const fresh = await DeliveryRequest.findById(delivery._id);
  return apiResponse.success(res, {
    message: "Status updated",
    data: fresh.toJSON(),
  });
});

/**
 * GET /deliveries/:id/timeline
 */
const getTimeline = asyncHandler(async (req, res) => {
  const timeline = await statusService.getTimeline(req.params.id, req.user);
  return apiResponse.success(res, { message: "Timeline", data: timeline });
});

/**
 * GET /deliveries/:id/recipient-code (vendor only)
 */
const getRecipientCode = asyncHandler(async (req, res) => {
  const deliveryService = require("../services/deliveryService");
  const data = await deliveryService.getRecipientCode(req.params.id, req.user._id);
  return apiResponse.success(res, { message: "Recipient code", data });
});

module.exports = { updateStatus, getTimeline, getRecipientCode };