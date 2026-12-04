// src/services/deliveryService.js
// Create, list, get, cancel delivery requests. Advanced filters for admin.

const crypto = require("crypto");
const AppError = require("../utils/AppError");
const {
  DeliveryRequest,
  DeliveryActivity,
  VendorProfile,
  User,
  RiderProfile,
} = require("../models");
const { DELIVERY_STATUS, NOTIFICATION_TYPE } = require("../constants/status");
const { ROLES } = require("../constants/roles");
const generateTrackingRef = require("../utils/generateTrackingRef");
const { RECIPIENT_CONFIRMATION_CODE: CONF_CODE } = require("../config/constants");
const notificationService = require("./notificationService");
const settingsService = require("./settingsService");
const { parsePagination, buildPaginationMeta } = require("../utils/pagination");
const { streamCsv } = require("../utils/csv");

function generateConfirmationCode() {
  const bytes = crypto.randomBytes(CONF_CODE.LENGTH);
  let out = "";
  for (let i = 0; i < CONF_CODE.LENGTH; i += 1) {
    out += CONF_CODE.ALPHABET[bytes[i] % CONF_CODE.ALPHABET.length];
  }
  return out;
}

async function createDelivery(vendorId, payload) {
  const vendor = await VendorProfile.findOne({ userId: vendorId });
  const businessName = vendor ? vendor.businessName : "Vendor";

  const buildDoc = (trackingReference) => ({
    trackingReference,
    vendorId,
    pickup: {
      address: payload.pickup.address,
      area: payload.pickup.area || "",
      contactName: payload.pickup.contactName || "",
      contactPhone: payload.pickup.contactPhone || "",
    },
    destination: {
      address: payload.destination.address,
      area: payload.destination.area || "",
      recipientName: payload.destination.recipientName,
      recipientPhone: payload.destination.recipientPhone,
    },
    package: {
      description: payload.package.description,
      category: payload.package.category,
      sizeOrWeight: payload.package.sizeOrWeight || "",
      specialInstructions: payload.package.specialInstructions || "",
    },
    preferredDeliveryDate: payload.preferredDeliveryDate ? new Date(payload.preferredDeliveryDate) : null,
    deliveryFee: payload.deliveryFee,
    paymentOnArrival: payload.paymentOnArrival !== false,
    status: DELIVERY_STATUS.PENDING,
    recipientConfirmationCode: generateConfirmationCode(),
    statusTimestamps: {},
  });

  let delivery = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const ref = generateTrackingRef();
    try {
      delivery = await DeliveryRequest.create(buildDoc(ref));
      break;
    } catch (err) {
      if (err.code === 11000 && err.keyPattern && err.keyPattern.trackingReference) continue;
      throw err;
    }
  }
  if (!delivery) throw AppError.internal("Could not generate a unique tracking reference after 5 attempts. Please retry.");

  await DeliveryActivity.create({
    deliveryRequestId: delivery._id,
    actorUserId: vendorId,
    actorRole: "vendor",
    status: DELIVERY_STATUS.PENDING,
    previousStatus: null,
    note: "Delivery request created",
    metadata: { trackingReference: delivery.trackingReference },
  });

  await notificationService.createNotification({
    userId: vendorId,
    type: NOTIFICATION_TYPE.DELIVERY_CREATED,
    title: "Delivery request created",
    message: "Tracking " + delivery.trackingReference + " for " + businessName + " is pending assignment.",
    relatedEntity: { kind: "delivery", id: delivery._id },
    link: "/vendor/deliveries/" + delivery._id.toString(),
  });

  return delivery.toJSON();
}

function buildFilter(requester, query) {
  const filter = {};

  if (requester.role === ROLES.VENDOR) {
    filter.vendorId = requester._id;
  } else if (requester.role === ROLES.RIDER) {
    filter.assignedRiderId = requester._id;
  } else if (requester.role === ROLES.ADMIN) {
    if (query.vendorId) filter.vendorId = query.vendorId;
    if (query.riderId) filter.assignedRiderId = query.riderId;
  }

  if (query.status) {
    const statuses = String(query.status).split(",").map((s) => s.trim()).filter(Boolean);
    if (statuses.length) filter.status = { $in: statuses };
  }
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.category) filter["package.category"] = query.category;
  if (query.search) {
    const s = String(query.search).trim();
    if (s) filter.trackingReference = { $regex: "^" + escapeRegex(s.toUpperCase()) };
  }
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) filter.createdAt.$lte = new Date(query.to);
  }
  return filter;
}

async function listDeliveries(requester, query) {
  const { page, limit, skip } = parsePagination(query);
  const filter = buildFilter(requester, query);

  const [items, total] = await Promise.all([
    DeliveryRequest.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    DeliveryRequest.countDocuments(filter),
  ]);

  const serialized = items.map((d) => d.toJSON());
  const enriched = await attachRiderNamesToDeliveries(serialized);

  return {
    items: enriched,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

/**
 * Attaches full rider info (safe fields only) to a serialized delivery.
 * Used by getDelivery so vendors see WHO is delivering their package.
 */
async function attachFullRiderInfo(delivery) {
  if (!delivery.assignedRiderId) return { ...delivery, assignedRider: null };
  try {
    const [user, profile] = await Promise.all([
      User.findById(delivery.assignedRiderId).select("_id fullName phone").lean(),
      RiderProfile.findOne({ userId: delivery.assignedRiderId })
        .select("profilePhotoUrl stats vehicle serviceArea")
        .lean(),
    ]);
    if (!user) return { ...delivery, assignedRider: null };
    return {
      ...delivery,
      assignedRider: {
        _id: user._id.toString(),
        fullName: user.fullName || "Unknown rider",
        phone: user.phone || "",
        profilePhotoUrl: (profile && profile.profilePhotoUrl) || "",
        rating: (profile && profile.stats && profile.stats.averageRating) || 0,
        totalReviews: (profile && profile.stats && profile.stats.totalReviews) || 0,
        vehicle: (profile && profile.vehicle) || { type: "", model: "", registrationNumber: "" },
        serviceArea: (profile && profile.serviceArea) || "",
      },
    };
  } catch (_e) {
    return { ...delivery, assignedRider: null };
  }
}

/**
 * Bulk-attaches minimal rider info (name only) to a list of serialized deliveries.
 * One query for the whole page — efficient for large lists.
 */
async function attachRiderNamesToDeliveries(deliveries) {
  if (!deliveries.length) return deliveries;
  const ids = [
    ...new Set(
      deliveries
        .map((d) => (d.assignedRiderId ? d.assignedRiderId.toString() : null))
        .filter(Boolean)
    ),
  ];
  if (!ids.length) return deliveries.map((d) => ({ ...d, assignedRider: null }));

  let riders = [];
  try {
    riders = await User.find({ _id: { $in: ids } }).select("_id fullName").lean();
  } catch (_e) {
    riders = [];
  }

  const nameMap = new Map(riders.map((r) => [r._id.toString(), r.fullName || "Unknown rider"]));

  return deliveries.map((d) => {
    if (!d.assignedRiderId) return { ...d, assignedRider: null };
    const key = d.assignedRiderId.toString();
    return {
      ...d,
      assignedRider: { _id: key, fullName: nameMap.get(key) || "Unknown rider" },
    };
  });
}

async function getDelivery(id, requester) {
  const delivery = await DeliveryRequest.findById(id);
  if (!delivery) throw AppError.notFound("Delivery not found");

  assertCanView(delivery, requester);
  const json = delivery.toJSON();
  return await attachFullRiderInfo(json);
}

function assertCanView(delivery, requester) {
  if (requester.role === ROLES.ADMIN) return;
  if (requester.role === ROLES.VENDOR) {
    if (delivery.vendorId.toString() === requester._id.toString()) return;
    throw AppError.forbidden("You do not have access to this delivery");
  }
  if (requester.role === ROLES.RIDER) {
    if (delivery.assignedRiderId && delivery.assignedRiderId.toString() === requester._id.toString()) return;
    throw AppError.forbidden("You do not have access to this delivery");
  }
  throw AppError.forbidden("You do not have access to this delivery");
}

async function cancelDelivery(id, requester, reason) {
  const delivery = await DeliveryRequest.findById(id);
  if (!delivery) throw AppError.notFound("Delivery not found");

  if (requester.role === ROLES.VENDOR) {
    if (delivery.vendorId.toString() !== requester._id.toString()) {
      throw AppError.forbidden("You can only cancel your own deliveries");
    }
  } else if (requester.role !== ROLES.ADMIN) {
    throw AppError.forbidden("Only vendors and admins can cancel deliveries");
  }

  const cancellableStatuses = [DELIVERY_STATUS.PENDING, DELIVERY_STATUS.ASSIGNED, DELIVERY_STATUS.ACCEPTED];
  if (!cancellableStatuses.includes(delivery.status)) {
    throw AppError.badRequest("Deliveries in status '" + delivery.status + "' cannot be cancelled");
  }

  if (requester.role === ROLES.VENDOR) {
    const settings = await settingsService.getSettings();
    const ageMs = Date.now() - new Date(delivery.createdAt).getTime();
    const windowMs = settings.cancellationWindowMinutes * 60 * 1000;
    if (ageMs > windowMs) {
      throw AppError.badRequest("Cancellation window of " + settings.cancellationWindowMinutes + " minutes has passed");
    }
  }

  const previous = delivery.status;
  const previousRiderId = delivery.assignedRiderId;
  delivery.status = DELIVERY_STATUS.CANCELLED;
  delivery.cancelledReason = reason || "Cancelled by " + requester.role;
  delivery.statusTimestamps = delivery.statusTimestamps || {};
  delivery.statusTimestamps.cancelledAt = new Date();
  await delivery.save();

  if (previousRiderId) {
    try {
      const { RiderProfile } = require("../models");
      const { RIDER_AVAILABILITY, RIDER_VERIFICATION } = require("../constants/status");
      const rp = await RiderProfile.findOne({ userId: previousRiderId });
      if (rp && rp.verificationStatus === RIDER_VERIFICATION.APPROVED && rp.availability === RIDER_AVAILABILITY.ON_DELIVERY) {
        rp.availability = RIDER_AVAILABILITY.AVAILABLE;
        await rp.save();
      }
    } catch (_e) { /* noop */ }
  }

  await DeliveryActivity.create({
    deliveryRequestId: delivery._id,
    actorUserId: requester._id,
    actorRole: requester.role,
    status: DELIVERY_STATUS.CANCELLED,
    previousStatus: previous,
    note: delivery.cancelledReason,
  });

  await notificationService.createNotification({
    userId: delivery.vendorId,
    type: NOTIFICATION_TYPE.CANCELLED,
    title: "Delivery cancelled",
    message: "Tracking " + delivery.trackingReference + " was cancelled" + (requester.role === "admin" ? " by an administrator" : "") + ".",
    relatedEntity: { kind: "delivery", id: delivery._id },
  });

  return delivery.toJSON();
}

async function getRecipientCode(id, vendorId) {
  const delivery = await DeliveryRequest.findById(id).select("+recipientConfirmationCode");
  if (!delivery) throw AppError.notFound("Delivery not found");
  if (delivery.vendorId.toString() !== vendorId.toString()) {
    throw AppError.forbidden("You can only view codes for your own deliveries");
  }
  return {
    deliveryId: delivery._id.toString(),
    trackingReference: delivery.trackingReference,
    recipientConfirmationCode: delivery.recipientConfirmationCode,
  };
}

async function getTimeline(id, requester) {
  const statusService = require("./statusService");
  return statusService.getTimeline(id, requester);
}

/**
 * Streams a CSV of deliveries matching the requester's scope + query.
 */
async function exportDeliveriesCsv(requester, query, res) {
  const filter = buildFilter(requester, query);
  const cursor = DeliveryRequest.find(filter)
    .sort({ createdAt: -1 })
    .select(
      "trackingReference status vendorId assignedRiderId pickup.area destination.area package.category deliveryFee paymentStatus createdAt statusTimestamps.deliveredAt"
    )
    .cursor();

  const columns = [
    { key: "trackingReference", header: "Tracking Reference" },
    { key: "status", header: "Status" },
    { key: "vendorId", header: "Vendor ID" },
    { key: "assignedRiderId", header: "Assigned Rider ID" },
    { key: "pickup.area", header: "Pickup Area" },
    { key: "destination.area", header: "Destination Area" },
    { key: "package.category", header: "Package Category" },
    { key: "deliveryFee", header: "Delivery Fee" },
    { key: "paymentStatus", header: "Payment Status" },
    { key: "createdAt", header: "Created At" },
    { key: "statusTimestamps.deliveredAt", header: "Delivered At" },
  ];

  const date = new Date().toISOString().slice(0, 10);
  await streamCsv(res, {
    filename: "deliveries-" + date + ".csv",
    columns,
    rows: cursor,
  });
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = {
  createDelivery,
  listDeliveries,
  getDelivery,
  cancelDelivery,
  getRecipientCode,
  getTimeline,
  exportDeliveriesCsv,
};