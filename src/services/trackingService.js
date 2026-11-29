// src/services/trackingService.js
// Public tracking lookup. Strictly redacted — explicit allowlist of fields.
// Never exposes vendor/rider/recipient identity, addresses, phones, or fees.

const AppError = require("../utils/AppError");
const { DeliveryRequest, DeliveryActivity } = require("../models");
const { DELIVERY_STATUS } = require("../constants/status");

// Only these statuses have a safe public note.
const SAFE_NOTES = Object.freeze({
  [DELIVERY_STATUS.PENDING]: "Delivery request created",
  [DELIVERY_STATUS.ASSIGNED]: "Delivery assigned to a rider",
  [DELIVERY_STATUS.ACCEPTED]: "Rider accepted the delivery",
  [DELIVERY_STATUS.PICKED_UP]: "Package picked up",
  [DELIVERY_STATUS.IN_TRANSIT]: "Package is in transit",
  [DELIVERY_STATUS.DELIVERED]: "Package delivered",
  [DELIVERY_STATUS.FAILED]: "Delivery attempt failed",
  [DELIVERY_STATUS.CANCELLED]: "Delivery was cancelled",
});

const REFERENCE_PATTERN = /^LMD-[A-Z0-9]{6}$/i;

/**
 * Returns public-safe tracking info for a reference.
 * Throws 400 for malformed reference, 404 for unknown reference.
 */
async function getPublicTracking(reference) {
  if (!reference || typeof reference !== "string") {
    throw AppError.badRequest("Tracking reference is required");
  }
  const ref = reference.trim().toUpperCase();
  if (!REFERENCE_PATTERN.test(ref)) {
    throw AppError.badRequest("Invalid tracking reference format");
  }

  const delivery = await DeliveryRequest.findOne({ trackingReference: ref });
  if (!delivery) throw AppError.notFound("Tracking reference not found");

  // Timeline from activities.
  const activities = await DeliveryActivity.find({
    deliveryRequestId: delivery._id,
  })
    .sort({ createdAt: 1 })
    .select("status createdAt");

  const timeline = activities
    .map((a) => ({
      status: a.status,
      note: SAFE_NOTES[a.status] || "Update",
      createdAt: a.createdAt,
    }))
    // Deduplicate back-to-back identical statuses (e.g., pending→pending via rejection).
    .filter((entry, idx, arr) => idx === 0 || arr[idx - 1].status !== entry.status);

  const lastUpdateAt =
    activities.length > 0
      ? activities[activities.length - 1].createdAt
      : delivery.createdAt;

  return {
    trackingReference: delivery.trackingReference,
    status: delivery.status,
    createdAt: delivery.createdAt,
    lastUpdateAt,
    pickupArea: delivery.pickup && delivery.pickup.area ? delivery.pickup.area : "Not provided",
    destinationArea:
      delivery.destination && delivery.destination.area
        ? delivery.destination.area
        : "Not provided",
    packageCategory:
      delivery.package && delivery.package.category ? delivery.package.category : "other",
    timeline,
  };
}

module.exports = { getPublicTracking };