// src/services/reviewService.js
const AppError = require("../utils/AppError");
const { Review, DeliveryRequest, RiderProfile } = require("../models");
const { DELIVERY_STATUS, NOTIFICATION_TYPE } = require("../constants/status");
const { ROLES } = require("../constants/roles");
const notificationService = require("./notificationService");
const { parsePagination, buildPaginationMeta } = require("../utils/pagination");

async function createReview(vendorId, { deliveryId, rating, feedback }) {
  const delivery = await DeliveryRequest.findById(deliveryId);
  if (!delivery) throw AppError.notFound("Delivery not found");
  if (delivery.vendorId.toString() !== vendorId.toString()) {
    throw AppError.forbidden("You can only review your own deliveries");
  }
  if (delivery.status !== DELIVERY_STATUS.DELIVERED) {
    throw AppError.badRequest("You can only review delivered deliveries");
  }
  if (!delivery.assignedRiderId) {
    throw AppError.badRequest("Delivery has no rider to review");
  }
  if (delivery.reviewedByVendor) {
    throw AppError.conflict("You have already reviewed this delivery");
  }

  let review;
  try {
    review = await Review.create({
      deliveryId: delivery._id,
      vendorId,
      riderId: delivery.assignedRiderId,
      rating,
      feedback: feedback || "",
    });
  } catch (err) {
    if (err.code === 11000) throw AppError.conflict("You have already reviewed this delivery");
    throw err;
  }

  delivery.reviewedByVendor = true;
  await delivery.save();
  await recomputeRiderRating(delivery.assignedRiderId);

  await notificationService.createNotification({
    userId: delivery.assignedRiderId,
    type: NOTIFICATION_TYPE.REVIEW_RECEIVED,
    title: "New review received",
    message: "You received a " + rating + "-star review for delivery " + delivery.trackingReference + ".",
    relatedEntity: { kind: "review", id: review._id },
  });

  return review.toJSON();
}

async function recomputeRiderRating(riderId) {
  const [agg] = await Review.aggregate([
    { $match: { riderId } },
    { $group: { _id: null, total: { $sum: 1 }, avg: { $avg: "$rating" } } },
  ]);
  const profile = await RiderProfile.findOne({ userId: riderId });
  if (!profile) return;
  profile.stats = profile.stats || {};
  profile.stats.totalReviews = agg ? agg.total : 0;
  profile.stats.averageRating = agg && agg.avg ? Number(agg.avg.toFixed(2)) : 0;
  await profile.save();
}

async function listReviews(requester, query) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};
  if (requester.role === ROLES.VENDOR) filter.vendorId = requester._id;
  else if (requester.role === ROLES.RIDER) filter.riderId = requester._id;
  if (query.riderId) filter.riderId = query.riderId;

  const [items, total] = await Promise.all([
    Review.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("riderId", "fullName")
      .populate("vendorId", "fullName"),
    Review.countDocuments(filter),
  ]);

  return {
    items: items.map((r) => r.toJSON()),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

module.exports = { createReview, listReviews, recomputeRiderRating };