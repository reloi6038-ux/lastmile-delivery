// src/services/auditService.js
const { AuditLog } = require("../models");
const logger = require("../config/logger");
const { parsePagination, buildPaginationMeta } = require("../utils/pagination");

async function log({ actorUserId = null, actorRole = "system", action, entity = { kind: "", id: null }, description = "", metadata = {}, req = null }) {
  try {
    const doc = { actorUserId, actorRole, action, entity, description, metadata };
    if (req) {
      doc.ipAddress = (req.ip || "").toString().slice(0, 60);
      doc.userAgent = (req.get ? req.get("user-agent") || "" : "").slice(0, 300);
    }
    return await AuditLog.create(doc);
  } catch (err) {
    logger.error("[audit] write failed", { error: err.message, action });
    return null;
  }
}

async function list(query) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};
  if (query.action) filter.action = query.action;
  if (query.actorUserId) filter.actorUserId = query.actorUserId;
  if (query.actorRole) filter.actorRole = query.actorRole;
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) filter.createdAt.$lte = new Date(query.to);
  }

  const [items, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("actorUserId", "fullName email role"),
    AuditLog.countDocuments(filter),
  ]);

  return { items: items.map((a) => a.toJSON()), meta: buildPaginationMeta({ page, limit, total }) };
}

module.exports = { log, list };