// src/jobs/autoConfirmDeliveries.js
// Auto-confirms deliveries that have been delivered for longer than
// PlatformSettings.autoConfirmDeliveryHours without vendor confirmation.
//
// Run manually:   npm run auto:confirm
// Scheduled:      Phase 29/30 will wire this to a Render Cron Job.

const { DeliveryRequest, DeliveryActivity, Notification } = require("../models");
const { connectDatabase, disconnectDatabase } = require("../config/db");
const { DELIVERY_STATUS } = require("../constants/status");
const settingsService = require("../services/settingsService");
const logger = require("../config/logger");

async function run() {
  const settings = await settingsService.getSettings();
  const hours = settings.autoConfirmDeliveryHours || 72;
  const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);

  const candidates = await DeliveryRequest.find({
    status: DELIVERY_STATUS.DELIVERED,
    vendorConfirmedAt: null,
    "statusTimestamps.deliveredAt": { $lte: cutoff },
  });

  let confirmed = 0;
  for (const delivery of candidates) {
    delivery.vendorConfirmedAt = new Date();
    delivery.vendorConfirmationNotes = "Auto-confirmed after " + hours + " hours";
    await delivery.save();

    await DeliveryActivity.create({
      deliveryRequestId: delivery._id,
      actorUserId: delivery.vendorId,
      actorRole: "system",
      status: DELIVERY_STATUS.DELIVERED,
      previousStatus: DELIVERY_STATUS.DELIVERED,
      note: "Auto-confirmed after " + hours + " hours without vendor action",
      metadata: { autoConfirmed: true },
    });

    await Notification.create({
      userId: delivery.vendorId,
      type: "delivery_confirmed",
      title: "Delivery auto-confirmed",
      message:
        "Delivery " +
        delivery.trackingReference +
        " was auto-confirmed after " +
        hours +
        " hours. If there was an issue, please open a dispute.",
      relatedEntity: { kind: "delivery", id: delivery._id },
    });

    confirmed += 1;
  }

  return { checked: candidates.length, confirmed };
}

async function main() {
  await connectDatabase();
  try {
    const result = await run();
    logger.info("[autoConfirm] Result", result);
  } finally {
    await disconnectDatabase();
  }
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error("[autoConfirm] Failed", { error: err.message });
      process.exit(1);
    });
}

module.exports = { run, main };