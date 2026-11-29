// src/controllers/notificationController.js
const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const notificationService = require("../services/notificationService");

const list = asyncHandler(async (req, res) => {
  const result = await notificationService.listForUser(req.user._id, req.query);
  return apiResponse.success(res, {
    message: "Notifications",
    data: result.items,
    meta: { ...result.meta, unreadCount: result.unreadCount },
  });
});

const count = asyncHandler(async (req, res) => {
  const unread = await notificationService.getUnreadCount(req.user._id);
  return apiResponse.success(res, { message: "Unread count", data: { unread } });
});

const markRead = asyncHandler(async (req, res) => {
  const updated = await notificationService.markRead(req.user._id, req.params.id);
  if (!updated) return apiResponse.success(res, { message: "Notification not found", data: null });
  return apiResponse.success(res, { message: "Notification marked read", data: updated.toJSON() });
});

const markAllRead = asyncHandler(async (req, res) => {
  const modified = await notificationService.markAllRead(req.user._id);
  return apiResponse.success(res, {
    message: "All notifications marked read",
    data: { modified },
  });
});

module.exports = { list, count, markRead, markAllRead };