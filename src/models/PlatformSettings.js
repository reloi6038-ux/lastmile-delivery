// src/models/PlatformSettings.js
// Platform-wide settings. Exactly one document must exist.
// Enforced by unique isSingleton = true.

const mongoose = require("mongoose");
const { PLATFORM_DEFAULTS } = require("../config/constants");

const platformSettingsSchema = new mongoose.Schema(
  {
    isSingleton: { type: Boolean, default: true, unique: true, immutable: true },
    defaultDeliveryFee: {
      type: Number,
      default: PLATFORM_DEFAULTS.DEFAULT_DELIVERY_FEE,
      min: 0,
    },
    cancellationWindowMinutes: {
      type: Number,
      default: PLATFORM_DEFAULTS.CANCELLATION_WINDOW_MINUTES,
      min: 0,
    },
    autoConfirmDeliveryHours: {
      type: Number,
      default: PLATFORM_DEFAULTS.AUTO_CONFIRM_DELIVERY_HOURS,
      min: 1,
    },
    maintenanceMode: { type: Boolean, default: false },
    contactEmail: { type: String, trim: true, maxlength: 120, default: "support@lastmile.local" },
    contactPhone: { type: String, trim: true, maxlength: 40, default: "" },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

platformSettingsSchema.set("toJSON", { virtuals: true, versionKey: false });

module.exports =
  mongoose.models.PlatformSettings ||
  mongoose.model("PlatformSettings", platformSettingsSchema);