// src/constants/status.js
// Every enum and lifecycle graph used across the platform.

/* ---------- User account status ---------- */
const USER_STATUS = Object.freeze({
  ACTIVE: "active",
  SUSPENDED: "suspended",
  DEACTIVATED: "deactivated",
});

/* ---------- Rider verification status ---------- */
const RIDER_VERIFICATION = Object.freeze({
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
});

/* ---------- Rider availability ---------- */
const RIDER_AVAILABILITY = Object.freeze({
  AVAILABLE: "available",
  UNAVAILABLE: "unavailable",
  ON_DELIVERY: "on_delivery",
});

/* ---------- Delivery lifecycle ---------- */
const DELIVERY_STATUS = Object.freeze({
  PENDING: "pending",
  ASSIGNED: "assigned",
  ACCEPTED: "accepted",
  PICKED_UP: "picked_up",
  IN_TRANSIT: "in_transit",
  DELIVERED: "delivered",
  FAILED: "failed",
  CANCELLED: "cancelled",
});

const DELIVERY_TRANSITIONS = Object.freeze({
  pending:    ["assigned", "cancelled"],
  assigned:   ["accepted", "pending", "cancelled"],
  accepted:   ["picked_up", "failed", "cancelled"],
  picked_up:  ["in_transit", "failed"],
  in_transit: ["delivered", "failed"],
  delivered:  [],
  failed:     [],
  cancelled:  [],
});

const DELIVERY_TRANSITION_ACTORS = Object.freeze({
  assigned:   ["admin"],
  accepted:   ["rider"],
  picked_up:  ["rider"],
  in_transit: ["rider"],
  delivered:  ["rider"],
  failed:     ["rider"],
  cancelled:  ["vendor", "admin"],
  pending:    ["admin"],
});

/* ---------- Payment confirmation ---------- */
const PAYMENT_STATUS = Object.freeze({
  UNPAID: "unpaid",
  PAID_ON_ARRIVAL: "paid_on_arrival",
  DISPUTED: "disputed",
});

/* ---------- Notification categories ---------- */
const NOTIFICATION_TYPE = Object.freeze({
  DELIVERY_CREATED: "delivery_created",
  RIDER_ASSIGNED: "rider_assigned",
  ASSIGNMENT_ACCEPTED: "assignment_accepted",
  ASSIGNMENT_REJECTED: "assignment_rejected",
  PICKED_UP: "picked_up",
  IN_TRANSIT: "in_transit",
  DELIVERED: "delivered",
  DELIVERY_FAILED: "delivery_failed",
  CANCELLED: "cancelled",
  DELIVERY_CONFIRMED: "delivery_confirmed",
  PAYMENT_RECORDED: "payment_recorded",
  RIDER_VERIFICATION: "rider_verification",
  DISPUTE_CREATED: "dispute_created",
  DISPUTE_RESOLVED: "dispute_resolved",
  REVIEW_RECEIVED: "review_received",
});

module.exports = {
  USER_STATUS,
  RIDER_VERIFICATION,
  RIDER_AVAILABILITY,
  DELIVERY_STATUS,
  DELIVERY_TRANSITIONS,
  DELIVERY_TRANSITION_ACTORS,
  PAYMENT_STATUS,
  NOTIFICATION_TYPE,
};