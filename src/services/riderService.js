// src/services/riderService.js
// Rider profile, uploads, availability, and dashboard stats.

const AppError = require("../utils/AppError");
const { RiderProfile, User, DeliveryRequest, Review } = require("../models");
const {
  RIDER_VERIFICATION,
  RIDER_AVAILABILITY,
  DELIVERY_STATUS,
  USER_STATUS,
} = require("../constants/status");
const pick = require("../utils/pick");
const cloudinaryClient = require("../config/cloudinary");
const auditService = require("./auditService");

const EDITABLE_FIELDS = ["serviceArea"];
const EDITABLE_VEHICLE_FIELDS = ["type", "model", "registrationNumber"];

/**
 * Returns the rider profile plus user summary.
 */
async function getProfile(userId) {
  const [user, profile] = await Promise.all([
    User.findById(userId),
    RiderProfile.findOne({ userId }),
  ]);
  if (!user) throw AppError.notFound("User not found");
  if (!profile) throw AppError.notFound("Rider profile not found");

  return {
    user: user.toJSON(),
    riderProfile: profile.toJSON(),
  };
}

/**
 * Updates allowlisted rider fields: serviceArea, vehicle.*.
 */
async function updateProfile(userId, patch) {
  const profile = await RiderProfile.findOne({ userId });
  if (!profile) throw AppError.notFound("Rider profile not found");

  const safe = pick(patch, EDITABLE_FIELDS);
  const vehicle = patch.vehicle || {};
  const safeVehicle = pick(vehicle, EDITABLE_VEHICLE_FIELDS);

  if (Object.keys(safe).length === 0 && Object.keys(safeVehicle).length === 0) {
    throw AppError.badRequest("No editable fields provided");
  }

  for (const [key, value] of Object.entries(safe)) profile[key] = value;
  for (const [key, value] of Object.entries(safeVehicle)) profile.vehicle[key] = value;

  await profile.save();
  return profile.toJSON();
}

/**
 * Uploads a profile photo to Cloudinary and stores URL + publicId.
 */
async function uploadProfilePhoto(userId, file) {
  if (!file) throw AppError.badRequest("No file provided");

  const profile = await RiderProfile.findOne({ userId });
  if (!profile) throw AppError.notFound("Rider profile not found");

  const result = await cloudinaryClient.uploadBuffer(file.buffer, {
    folder: cloudinaryClient.folder + "/riders/photos",
    publicId: "rider_" + userId.toString() + "_" + Date.now(),
    resourceType: "image",
    transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }],
  });

  // Clean up the old photo if any.
  if (profile.profilePhotoPublicId) {
    await cloudinaryClient.deleteAsset(profile.profilePhotoPublicId);
  }

  profile.profilePhotoUrl = result.url;
  profile.profilePhotoPublicId = result.publicId;
  await profile.save();

  return {
    profilePhotoUrl: profile.profilePhotoUrl,
    profilePhotoPublicId: profile.profilePhotoPublicId,
  };
}

/**
 * Uploads a verification document.
 * type: nin | drivers_license | vehicle_registration | other
 */
async function uploadDocument(userId, file, type) {
  if (!file) throw AppError.badRequest("No file provided");
  if (!["nin", "drivers_license", "vehicle_registration", "other"].includes(type)) {
    throw AppError.badRequest("Invalid document type");
  }

  const profile = await RiderProfile.findOne({ userId });
  if (!profile) throw AppError.notFound("Rider profile not found");

  const result = await cloudinaryClient.uploadBuffer(file.buffer, {
    folder: cloudinaryClient.folder + "/riders/documents",
    publicId: "doc_" + userId.toString() + "_" + type + "_" + Date.now(),
    resourceType: "auto",
  });

  profile.documents.push({
    type,
    url: result.url,
    publicId: result.publicId,
    uploadedAt: new Date(),
  });
  await profile.save();

  return profile.documents[profile.documents.length - 1];
}

/**
 * Sets rider availability. Blocked unless verification is approved.
 */
async function setAvailability(userId, availability) {
  if (!Object.values(RIDER_AVAILABILITY).includes(availability)) {
    throw AppError.badRequest("Invalid availability value");
  }

  const profile = await RiderProfile.findOne({ userId });
  if (!profile) throw AppError.notFound("Rider profile not found");

  if (profile.verificationStatus !== RIDER_VERIFICATION.APPROVED) {
    throw AppError.forbidden(
      "You must be verified before setting availability. Current status: " +
        profile.verificationStatus
    );
  }

  // Riders on an active delivery cannot toggle to unavailable directly.
  if (profile.availability === RIDER_AVAILABILITY.ON_DELIVERY) {
    throw AppError.badRequest(
      "You have an active delivery. Complete it before changing availability."
    );
  }

  profile.availability = availability;
  await profile.save();

  return { availability: profile.availability };
}

/**
 * Returns stats for the rider dashboard.
 * Uses single aggregation over DeliveryRequest + a Review aggregation.
 */
async function getStats(userId) {
  const statusKeys = Object.values(DELIVERY_STATUS);
  const byStatus = {};
  for (const key of statusKeys) byStatus[key] = 0;

  const [deliveryAgg, reviewAgg] = await Promise.all([
    DeliveryRequest.aggregate([
      { $match: { assignedRiderId: userId } },
      { $group: { _id: "$status", count: { $sum: 1 }, fee: { $sum: "$deliveryFee" } } },
    ]),
    Review.aggregate([
      { $match: { riderId: userId } },
      {
        $group: {
          _id: null,
          totalReviews: { $sum: 1 },
          avgRating: { $avg: "$rating" },
        },
      },
    ]),
  ]);

  let totalDeliveries = 0;
  let totalFees = 0;
  for (const row of deliveryAgg) {
    if (byStatus[row._id] !== undefined) byStatus[row._id] = row.count;
    totalDeliveries += row.count;
    totalFees += row.fee || 0;
  }

  const completed = byStatus[DELIVERY_STATUS.DELIVERED] || 0;
  const failed = byStatus[DELIVERY_STATUS.FAILED] || 0;
  const finished = completed + failed;
  const review = (reviewAgg && reviewAgg[0]) || { totalReviews: 0, avgRating: 0 };

  // Performance score: 70% completion ratio + 30% rating ratio (0-1 each).
  const completionRatio = finished > 0 ? completed / finished : 0;
  const ratingRatio = review.avgRating ? review.avgRating / 5 : 0;
  const performanceScore = Number(
    ((completionRatio * 0.7 + ratingRatio * 0.3) * 100).toFixed(1)
  );

  return {
    totalDeliveries,
    byStatus,
    completed,
    failed,
    completionRate: finished > 0 ? Number(((completed / finished) * 100).toFixed(1)) : 0,
    averageRating: review.avgRating ? Number(review.avgRating.toFixed(2)) : 0,
    totalReviews: review.totalReviews || 0,
    totalEarnings: Number(totalFees.toFixed(2)),
    performanceScore,
  };
}

/**
 * ADMIN: List riders with filters + pagination.
 */
async function listRiders({ page, limit, skip }, { verificationStatus, status } = {}) {
  const userQuery = { role: "rider" };
  if (status) userQuery.status = status;

  const profileQuery = {};
  if (verificationStatus) profileQuery.verificationStatus = verificationStatus;

  const users = await User.find(userQuery).skip(skip).limit(limit).sort({ createdAt: -1 });
  const userIds = users.map((u) => u._id);

  const profiles = await RiderProfile.find({ userId: { $in: userIds }, ...profileQuery });

  // Merge and filter out users whose profile doesn't match.
  const filtered = users
    .map((u) => {
      const profile = profiles.find((p) => p.userId.toString() === u._id.toString());
      if (!profile) return null;
      return { user: u.toJSON(), riderProfile: profile.toJSON() };
    })
    .filter(Boolean);

  const total = await User.countDocuments(userQuery);

  return { items: filtered, total };
}

/**
 * ADMIN: Approve or reject a rider.
 */
async function verifyRider(adminUserId, riderUserId, { decision, notes }) {
  if (!["approved", "rejected"].includes(decision)) {
    throw AppError.badRequest("decision must be 'approved' or 'rejected'");
  }

  const profile = await RiderProfile.findOne({ userId: riderUserId });
  if (!profile) throw AppError.notFound("Rider profile not found");

  profile.verificationStatus = decision;
  profile.verificationNotes = notes || "";
  profile.verifiedAt = new Date();
  profile.verifiedBy = adminUserId;

  // Rejecting forces availability off.
  if (decision === "rejected") {
    profile.availability = RIDER_AVAILABILITY.UNAVAILABLE;
  }

  await profile.save();

  auditService.log({
    actorUserId: adminUserId,
    actorRole: "admin",
    action: "rider.verify",
    entity: { kind: "rider", id: riderUserId },
    description: "Rider verification " + decision + (notes ? ": " + notes : ""),
    metadata: { decision },
  });

  return profile.toJSON();
}

/**
 * ADMIN: Suspend a rider (sets user.status = suspended, availability = unavailable).
 */
async function suspendRider(riderUserId) {
  const user = await User.findById(riderUserId);
  if (!user) throw AppError.notFound("User not found");
  if (user.role !== "rider") throw AppError.badRequest("User is not a rider");

  user.status = USER_STATUS.SUSPENDED;
  await user.save();

  const profile = await RiderProfile.findOne({ userId: riderUserId });
  if (profile) {
    profile.availability = RIDER_AVAILABILITY.UNAVAILABLE;
    await profile.save();
  }

  return { userId: user._id, status: user.status };
}

module.exports = {
  getProfile,
  updateProfile,
  uploadProfilePhoto,
  uploadDocument,
  setAvailability,
  getStats,
  listRiders,
  verifyRider,
  suspendRider,
  EDITABLE_FIELDS,
};