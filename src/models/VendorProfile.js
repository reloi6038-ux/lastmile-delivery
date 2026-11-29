// src/models/VendorProfile.js
// Business data for vendor users. 1:1 with User (role=vendor).

const mongoose = require("mongoose");

const vendorProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    businessName: {
      type: String,
      required: [true, "Business name is required"],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    businessCategory: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "General",
    },
    businessAddress: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    city: { type: String, trim: true, maxlength: 80, default: "" },
    state: { type: String, trim: true, maxlength: 80, default: "" },
    socialHandle: { type: String, trim: true, maxlength: 100, default: "" },
    logoUrl: { type: String, trim: true, default: "" },
    defaultPickupAddress: { type: String, trim: true, maxlength: 300, default: "" },
  },
  { timestamps: true }
);

vendorProfileSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
});

module.exports =
  mongoose.models.VendorProfile || mongoose.model("VendorProfile", vendorProfileSchema);