// src/config/cloudinary.js
// Cloudinary SDK singleton.
// Wraps the low-level SDK with typed helpers and enforces config presence.

const { v2: cloudinary } = require("cloudinary");
const env = require("./env");

const isConfigured = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

/**
 * Uploads a buffer to Cloudinary.
 * @param {Buffer} buffer
 * @param {Object} options - { folder, publicId, resourceType, transformation }
 * @returns {Promise<{ url, publicId, format, bytes }>}
 */
function uploadBuffer(buffer, { folder, publicId, resourceType = "image", transformation } = {}) {
  if (!isConfigured) {
    const err = new Error(
      "Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to .env"
    );
    err.statusCode = 500;
    throw err;
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: folder || env.cloudinary.folder,
        public_id: publicId,
        resource_type: resourceType,
        transformation,
        overwrite: true,
        invalidate: true,
      },
      (err, result) => {
        if (err) return reject(err);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          bytes: result.bytes,
        });
      }
    );
    stream.end(buffer);
  });
}

/**
 * Deletes a Cloudinary asset by public ID.
 */
async function deleteAsset(publicId, { resourceType = "image" } = {}) {
  if (!isConfigured) return { result: "skipped" };
  try {
    return await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (err) {
    return { result: "error", error: err.message };
  }
}

module.exports = {
  cloudinary,
  isConfigured,
  uploadBuffer,
  deleteAsset,
  folder: env.cloudinary.folder,
};