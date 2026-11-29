// src/services/settingsService.js
// Reads the PlatformSettings singleton.
// Auto-creates defaults on first access (idempotent).

const { PlatformSettings } = require("../models");
const { PLATFORM_DEFAULTS } = require("../config/constants");

async function getSettings() {
  let settings = await PlatformSettings.findOne({ isSingleton: true });
  if (!settings) {
    try {
      settings = await PlatformSettings.create({
        isSingleton: true,
        defaultDeliveryFee: PLATFORM_DEFAULTS.DEFAULT_DELIVERY_FEE,
        cancellationWindowMinutes: PLATFORM_DEFAULTS.CANCELLATION_WINDOW_MINUTES,
        autoConfirmDeliveryHours: PLATFORM_DEFAULTS.AUTO_CONFIRM_DELIVERY_HOURS,
      });
    } catch (err) {
      // Another concurrent request may have created it; re-fetch.
      if (err.code === 11000) {
        settings = await PlatformSettings.findOne({ isSingleton: true });
      } else {
        throw err;
      }
    }
  }
  return settings;
}

async function updateSettings(adminUserId, patch) {
  const settings = await getSettings();
  const allowed = [
    "defaultDeliveryFee",
    "cancellationWindowMinutes",
    "autoConfirmDeliveryHours",
    "maintenanceMode",
    "contactEmail",
    "contactPhone",
  ];
  for (const key of allowed) {
    if (patch[key] !== undefined) settings[key] = patch[key];
  }
  settings.updatedBy = adminUserId;
  await settings.save();
  return settings.toJSON();
}

module.exports = { getSettings, updateSettings };