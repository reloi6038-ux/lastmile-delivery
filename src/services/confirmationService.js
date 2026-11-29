// src/services/confirmationService.js
// Vendor confirms delivery + records manual payment confirmation.
// Also lists payment records for the vendor dashboard.

const AppError = require("../utils/AppError");
const {
  DeliveryRequest,
  DeliveryActivity,
  Notification,
} = require("../models");
const {
  DELIVERY_STATUS,
  PAYMENT_STATUS,
  NOTIFICATION_TYPE,
} = require("../constants/status");
const { ROLES } = require("../constants/roles");
const notificationService = require("./notificationService");
const { parsePagination, buildPaginationMeta } = require("../utils/pagination");

/**
 * Loads a delivery the vendor owns and enforces delivered status.
 */
async function loadVendorDeliveredDelivery(vendorId, deliveryId) {
  const delivery = await DeliveryRequest.findById(deliveryId);
  if (!delivery) throw AppError.notFound("Delivery not found");
  if (delivery.vendorId.toString() !== vendorId.toString()) {
    throw AppError.forbidden("You can only manage your own deliveries");
  }
  if (delivery.status !== DELIVERY_STATUS.DELIVERED) {
    throw AppError.badRequest(
      "Only delivered deliveries can be confirmed (current: " + delivery.status + ")"
    );
  }
  return delivery;
}

/**
 * Confirms successful delivery. Idempotency guarded.
 */
async function confirmDelivery(vendorId, deliveryId, notes) {
  const delivery = await loadVendorDeliveredDelivery(vendorId, deliveryId);

  if (delivery.vendorConfirmedAt) {
    throw AppError.conflict(
      "Delivery already confirmed at " + delivery.vendorConfirmedAt.toISOString()
    );
  }

  delivery.vendorConfirmedAt = new Date();
  delivery.vendorConfirmationNotes = notes || "";
  await delivery.save();

  await DeliveryActivity.create({
    deliveryRequestId: delivery._id,
    actorUserId: vendorId,
    actorRole: "vendor",
    status: DELIVERY_STATUS.DELIVERED,
    previousStatus: DELIVERY_STATUS.DELIVERED,
    note: "Vendor confirmed delivery" + (notes ? ": " + notes : ""),
  });

  return delivery.toJSON();
}

/**
 * Records manual payment status.
 */
async function recordPayment(vendorId, deliveryId, { status, notes }) {
  if (!Object.values(PAYMENT_STATUS).includes(status)) {
    throw AppError.badRequest("Invalid payment status");
  }

  const delivery = await loadVendorDeliveredDelivery(vendorId, deliveryId);

  if (status === PAYMENT_STATUS.DISPUTED) {
    if (!notes || notes.trim().length < 10) {
      throw AppError.badRequest(
        "A note of at least 10 characters is required when disputing payment"
      );
    }
  }

  const previous = delivery.paymentStatus;
  delivery.paymentStatus = status;
  delivery.paymentRecordedAt = new Date();
  delivery.paymentRecordedBy = vendorId;
  delivery.paymentNotes = notes || "";
  await delivery.save();

  await DeliveryActivity.create({
    deliveryRequestId: delivery._id,
    actorUserId: vendorId,
    actorRole: "vendor",
    status: delivery.status,
    previousStatus: delivery.status,
    note:
      "Payment status changed: " +
      previous +
      " → " +
      status +
      (notes ? " (" + notes + ")" : ""),
    metadata: { paymentStatus: status },
  });

  // Notify admins of disputes.
  if (status === PAYMENT_STATUS.DISPUTED) {
    const { User } = require("../models");
    const admins = await User.find({ role: ROLES.ADMIN, status: "active" }).select("_id");
    await Promise.all(
      admins.map((admin) =>
        notificationService.createNotification({
          userId: admin._id,
          type: NOTIFICATION_TYPE.PAYMENT_RECORDED,
          title: "Payment dispute raised",
          message:
            "Vendor disputed payment on delivery " + delivery.trackingReference + ".",
          relatedEntity: { kind: "delivery", id: delivery._id },
          link: "/admin/deliveries/" + delivery._id.toString(),
        })
      )
    );
  }

  return delivery.toJSON();
}

/**
 * Lists deliveries for the vendor with their payment state.
 */
async function listForVendor(vendorId, query) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {
    vendorId,
    status: DELIVERY_STATUS.DELIVERED,
  };

  if (query.paymentStatus) {
    filter.paymentStatus = query.paymentStatus;
  }

  if (query.from || query.to) {
    filter["statusTimestamps.deliveredAt"] = {};
    if (query.from) filter["statusTimestamps.deliveredAt"].$gte = new Date(query.from);
    if (query.to) filter["statusTimestamps.deliveredAt"].$lte = new Date(query.to);
  }

  const [items, total] = await Promise.all([
    DeliveryRequest.find(filter).sort({ "statusTimestamps.deliveredAt": -1 }).skip(skip).limit(limit),
    DeliveryRequest.countDocuments(filter),
  ]);

  return {
    items: items.map((d) => d.toJSON()),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

module.exports = { confirmDelivery, recordPayment, listForVendor };