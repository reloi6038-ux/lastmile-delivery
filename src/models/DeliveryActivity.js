// src/models/DeliveryActivity.js
// Immutable log of every status change and key event on a delivery.

const mongoose = require("mongoose");
const { DELIVERY_STATUS } = require("../constants/status");

const deliveryActivitySchema = new mongoose.Schema(
  {
    deliveryRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeliveryRequest",
      required: true,
      index: true,
    },
    actorUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    actorRole: {
      type: String,
      enum: ["admin", "vendor", "rider", "system"],
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(DELIVERY_STATUS),
      required: true,
    },
    previousStatus: {
      type: String,
      enum: [...Object.values(DELIVERY_STATUS), null],
      default: null,
    },
    note: { type: String, trim: true, maxlength: 500, default: "" },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

deliveryActivitySchema.index({ deliveryRequestId: 1, createdAt: 1 });

deliveryActivitySchema.set("toJSON", { virtuals: true, versionKey: false });

module.exports =
  mongoose.models.DeliveryActivity ||
  mongoose.model("DeliveryActivity", deliveryActivitySchema);