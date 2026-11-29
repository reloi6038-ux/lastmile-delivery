// src/models/index.js
// Aggregated model exports.

const User = require("./User");
const VendorProfile = require("./VendorProfile");
const RiderProfile = require("./RiderProfile");
const DeliveryRequest = require("./DeliveryRequest");
const DeliveryActivity = require("./DeliveryActivity");
const Notification = require("./Notification");
const Review = require("./Review");
const Dispute = require("./Dispute");
const PasswordResetToken = require("./PasswordResetToken");
const AuditLog = require("./AuditLog");
const PlatformSettings = require("./PlatformSettings");

module.exports = {
  User,
  VendorProfile,
  RiderProfile,
  DeliveryRequest,
  DeliveryActivity,
  Notification,
  Review,
  Dispute,
  PasswordResetToken,
  AuditLog,
  PlatformSettings,
};