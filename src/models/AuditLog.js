// src/models/AuditLog.js
// Append-only audit trail of admin and system actions.

const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    actorUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    actorRole: {
      type: String,
      enum: ["admin", "vendor", "rider", "system"],
      required: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    entity: {
      kind: { type: String, trim: true, maxlength: 40, default: "" },
      id: { type: mongoose.Schema.Types.ObjectId, default: null },
    },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, trim: true, maxlength: 60, default: "" },
    userAgent: { type: String, trim: true, maxlength: 300, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ createdAt: -1 });

auditLogSchema.set("toJSON", { virtuals: true, versionKey: false });

module.exports = mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);