// src/models/DeliveryRequest.js
// Central delivery record. Includes embedded assignment history,
// per-stage timestamps, and payment confirmation fields.

const mongoose = require("mongoose");
const { DELIVERY_STATUS, PAYMENT_STATUS } = require("../constants/status");

const assignmentHistorySchema = new mongoose.Schema(
  {
    riderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedAt: { type: Date, default: Date.now },
    unassignedAt: { type: Date, default: null },
    reason: {
      type: String,
      enum: ["initial", "reassignment", "rejection", "cancellation"],
      default: "initial",
    },
    note: { type: String, trim: true, maxlength: 300, default: "" },
  },
  { _id: false }
);

const deliveryRequestSchema = new mongoose.Schema(
  {
    trackingReference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },

    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    pickup: {
      address: { type: String, required: true, trim: true, maxlength: 300 },
      area: { type: String, trim: true, maxlength: 120, default: "" },
      contactName: { type: String, trim: true, maxlength: 100, default: "" },
      contactPhone: {
        type: String,
        trim: true,
        match: [/^\+?[0-9\s\-()]{7,20}$/, "Invalid pickup phone"],
        default: "",
      },
    },

    destination: {
      address: { type: String, required: true, trim: true, maxlength: 300 },
      area: { type: String, trim: true, maxlength: 120, default: "" },
      recipientName: { type: String, required: true, trim: true, maxlength: 100 },
      recipientPhone: {
        type: String,
        required: true,
        trim: true,
        match: [/^\+?[0-9\s\-()]{7,20}$/, "Invalid recipient phone"],
      },
    },

    package: {
      description: { type: String, required: true, trim: true, maxlength: 500 },
      category: {
        type: String,
        required: true,
        enum: [
          "documents",
          "clothing",
          "food",
          "electronics",
          "cosmetics",
          "fragile",
          "other",
        ],
      },
      sizeOrWeight: { type: String, trim: true, maxlength: 60, default: "" },
      specialInstructions: { type: String, trim: true, maxlength: 500, default: "" },
    },

    preferredDeliveryDate: { type: Date, default: null },

    deliveryFee: { type: Number, required: true, min: 0 },
    paymentOnArrival: { type: Boolean, default: true },

    status: {
      type: String,
      enum: Object.values(DELIVERY_STATUS),
      default: DELIVERY_STATUS.PENDING,
      index: true,
    },

    assignedRiderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    assignmentHistory: { type: [assignmentHistorySchema], default: [] },

    recipientConfirmationCode: {
      type: String,
      required: true,
      select: false,
    },

    statusTimestamps: {
      assignedAt: { type: Date, default: null },
      acceptedAt: { type: Date, default: null },
      pickedUpAt: { type: Date, default: null },
      inTransitAt: { type: Date, default: null },
      deliveredAt: { type: Date, default: null },
      failedAt: { type: Date, default: null },
      cancelledAt: { type: Date, default: null },
    },

    failedReason: { type: String, trim: true, maxlength: 500, default: "" },
    cancelledReason: { type: String, trim: true, maxlength: 500, default: "" },

    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.UNPAID,
      index: true,
    },
    paymentRecordedAt: { type: Date, default: null },
    paymentRecordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    paymentNotes: { type: String, trim: true, maxlength: 500, default: "" },

    vendorConfirmedAt: { type: Date, default: null },
    vendorConfirmationNotes: { type: String, trim: true, maxlength: 500, default: "" },

    reviewedByVendor: { type: Boolean, default: false },
  },
  { timestamps: true }
);

deliveryRequestSchema.index({ vendorId: 1, status: 1, createdAt: -1 });
deliveryRequestSchema.index({ assignedRiderId: 1, status: 1, createdAt: -1 });
deliveryRequestSchema.index({ status: 1, createdAt: -1 });

deliveryRequestSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform(doc, ret) {
    delete ret.recipientConfirmationCode;
    return ret;
  },
});

module.exports =
  mongoose.models.DeliveryRequest ||
  mongoose.model("DeliveryRequest", deliveryRequestSchema);