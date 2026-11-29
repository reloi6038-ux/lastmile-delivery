// src/models/RiderProfile.js
// Rider verification, vehicle, and availability data. 1:1 with User (role=rider).

const mongoose = require("mongoose");
const { RIDER_VERIFICATION, RIDER_AVAILABILITY } = require("../constants/status");

const documentSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ["nin", "drivers_license", "vehicle_registration", "other"],
    },
    url: { type: String, required: true },
    publicId: { type: String, default: "" },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const riderProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    profilePhotoUrl: { type: String, trim: true, default: "" },
    profilePhotoPublicId: { type: String, default: "" },

    verificationStatus: {
      type: String,
      enum: Object.values(RIDER_VERIFICATION),
      default: RIDER_VERIFICATION.PENDING,
      index: true,
    },
    verificationNotes: { type: String, trim: true, maxlength: 500, default: "" },
    verifiedAt: { type: Date, default: null },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    availability: {
      type: String,
      enum: Object.values(RIDER_AVAILABILITY),
      default: RIDER_AVAILABILITY.UNAVAILABLE,
      index: true,
    },

    nin: { type: String, trim: true, maxlength: 20, default: "" },

    vehicle: {
      type: { type: String, trim: true, maxlength: 40, default: "" },
      model: { type: String, trim: true, maxlength: 60, default: "" },
      registrationNumber: { type: String, trim: true, maxlength: 30, default: "" },
    },

    serviceArea: { type: String, trim: true, maxlength: 120, default: "" },

    documents: { type: [documentSchema], default: [] },

    stats: {
      totalDeliveries: { type: Number, default: 0, min: 0 },
      completedDeliveries: { type: Number, default: 0, min: 0 },
      failedDeliveries: { type: Number, default: 0, min: 0 },
      averageRating: { type: Number, default: 0, min: 0, max: 5 },
      totalReviews: { type: Number, default: 0, min: 0 },
    },
  },
  { timestamps: true }
);

riderProfileSchema.index({ verificationStatus: 1, availability: 1 });

riderProfileSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
});

module.exports =
  mongoose.models.RiderProfile || mongoose.model("RiderProfile", riderProfileSchema);