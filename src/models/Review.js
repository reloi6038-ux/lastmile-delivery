// src/models/Review.js
// Vendor-to-rider review for a completed delivery.
// Unique per (deliveryId, vendorId) — prevents duplicates at the DB level.

const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    deliveryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeliveryRequest",
      required: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    riderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: [1, "Rating must be at least 1"],
      max: [5, "Rating must be at most 5"],
    },
    feedback: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { timestamps: true }
);

reviewSchema.index({ deliveryId: 1, vendorId: 1 }, { unique: true });
reviewSchema.index({ riderId: 1, createdAt: -1 });

reviewSchema.set("toJSON", { virtuals: true, versionKey: false });

module.exports = mongoose.models.Review || mongoose.model("Review", reviewSchema);