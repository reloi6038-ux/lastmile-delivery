// src/models/Notification.js
// In-app notification for a specific user.

const mongoose = require("mongoose");
const { NOTIFICATION_TYPE } = require("../constants/status");

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: Object.values(NOTIFICATION_TYPE),
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    relatedEntity: {
      kind: {
        type: String,
        enum: ["delivery", "review", "dispute", "rider", "system"],
        default: "system",
      },
      id: { type: mongoose.Schema.Types.ObjectId, default: null },
    },
    link: { type: String, trim: true, maxlength: 300, default: "" },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

notificationSchema.set("toJSON", { virtuals: true, versionKey: false });

module.exports =
  mongoose.models.Notification || mongoose.model("Notification", notificationSchema);