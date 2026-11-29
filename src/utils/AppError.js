// src/utils/AppError.js
// A single error class the whole app throws.
// The global error handler converts it into a JSON response.

class AppError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message = "Bad request", errors = null) {
    return new AppError(message, 400, errors);
  }

  static unauthenticated(message = "Authentication required") {
    return new AppError(message, 401);
  }

  static forbidden(message = "Forbidden") {
    return new AppError(message, 403);
  }

  static notFound(message = "Resource not found") {
    return new AppError(message, 404);
  }

  static conflict(message = "Conflict", errors = null) {
    return new AppError(message, 409, errors);
  }

  static unprocessable(message = "Unprocessable request", errors = null) {
    return new AppError(message, 422, errors);
  }

  static tooManyRequests(message = "Too many requests") {
    return new AppError(message, 429);
  }

  static internal(message = "Internal server error") {
    return new AppError(message, 500);
  }
}

module.exports = AppError;