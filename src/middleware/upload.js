// src/middleware/upload.js
// Multer memory storage + safe file validation.
// Files never touch disk; they go straight to Cloudinary from memory.

const multer = require("multer");
const AppError = require("../utils/AppError");

const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"];
const DOC_MIMES = [...IMAGE_MIMES, "application/pdf"];

function makeMulter(allowedMimes) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_SIZE_BYTES, files: 1 },
    fileFilter: (req, file, cb) => {
      if (!allowedMimes.includes(file.mimetype)) {
        return cb(
          AppError.badRequest(
            "Unsupported file type. Allowed: " + allowedMimes.join(", ")
          )
        );
      }
      return cb(null, true);
    },
  });
}

const uploadImageMulter = makeMulter(IMAGE_MIMES);
const uploadDocMulter = makeMulter(DOC_MIMES);

/**
 * Middleware: single image (profile photo).
 */
function uploadSingleImage(fieldName) {
  const handler = uploadImageMulter.single(fieldName);
  return (req, res, next) => {
    handler(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(AppError.badRequest("File too large. Maximum 5 MB."));
        }
        return next(AppError.badRequest("Upload error: " + err.message));
      }
      return next(err);
    });
  };
}

/**
 * Middleware: single document (image or PDF).
 */
function uploadSingleDocument(fieldName) {
  const handler = uploadDocMulter.single(fieldName);
  return (req, res, next) => {
    handler(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(AppError.badRequest("File too large. Maximum 5 MB."));
        }
        return next(AppError.badRequest("Upload error: " + err.message));
      }
      return next(err);
    });
  };
}

module.exports = {
  uploadSingleImage,
  uploadSingleDocument,
  MAX_SIZE_BYTES,
  IMAGE_MIMES,
  DOC_MIMES,
};