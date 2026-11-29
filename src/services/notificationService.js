// src/services/notificationService.js
// Create, list, and mark notifications.

const { Notification } = require("../models");
const { NOTIFICATION_TYPE } = require("../constants/status");
const { parsePagination, buildPaginationMeta } = require("../utils/pagination");

async function createNotification({
  userId,
  type,
  title,
  message,
  relatedEntity,
  link,
}) {
  if (!Object.values(NOTIFICATION_TYPE).includes(type)) {
    throw new Error("Invalid notification type: " + type);
  }
  return Notification.create({
    userId,
    type,
    title,
    message,
    relatedEntity: relatedEntity || { kind: "system", id: null },
    link: link || "",
  });
}

async function listForUser(userId, query) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { userId };
  if (query.unread === "true") filter.isRead = false;

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  return { items, total, unreadCount, meta: buildPaginationMeta({ page, limit, total }) };
}

async function markRead(userId, notificationId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  );
}

async function markAllRead(userId) {
  const result = await Notification.updateMany(
    { userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return result.modifiedCount;
}

async function getUnreadCount(userId) {
  return Notification.countDocuments({ userId, isRead: false });
}

module.exports = {
  createNotification,
  listForUser,
  markRead,
  markAllRead,
  getUnreadCount,
};