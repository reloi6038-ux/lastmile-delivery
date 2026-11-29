// src/models/Dispute.js
// Problem report filed by a vendor or admin against a delivery.

const mongoose = require("mongoose");

const disputeSchema = new mongoose.Schema(
  {
    deliveryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeliveryRequest",
      required: true,
      index: true,
    },
    raisedByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    raisedByRole: {
      type: String,
      enum: ["vendor", "admin"],
      required: true,
    },
    category: {
      type: String,
      required: true,
      enum: [
        "late_delivery",
        "damaged_package",
        "missing_package",
        "wrong_address",
        "payment_issue",
        "rider_conduct",
        "other",
      ],
    },
    description: { type: String, required: true, trim: true, maxlength: 1000 },

    status: {
      type: String,
      enum: ["open", "under_review", "resolved", "rejected"],
      default: "open",
      index: true,
    },
    resolutionNotes: { type: String, trim: true, maxlength: 1000, default: "" },
    resolvedAt: { type: Date, default: null },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

disputeSchema.index({ status: 1, createdAt: -1 });

disputeSchema.set("toJSON", { virtuals: true, versionKey: false });

module.exports = mongoose.models.Dispute || mongoose.model("Dispute", disputeSchema);