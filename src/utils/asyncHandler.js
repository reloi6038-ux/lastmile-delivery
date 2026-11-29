// src/utils/asyncHandler.js
// Wraps async route handlers so rejected promises hit the Express error handler.

function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;