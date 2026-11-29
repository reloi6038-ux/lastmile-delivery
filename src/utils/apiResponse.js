// src/utils/apiResponse.js
// Standard response envelope used by every controller.

function success(res, { statusCode = 200, message = "OK", data = null, meta = null } = {}) {
  const body = { success: true, message };
  if (data !== null) body.data = data;
  if (meta !== null) body.meta = meta;
  return res.status(statusCode).json(body);
}

function created(res, { message = "Created", data = null } = {}) {
  return success(res, { statusCode: 201, message, data });
}

function noContent(res) {
  return res.status(204).send();
}

module.exports = { success, created, noContent };