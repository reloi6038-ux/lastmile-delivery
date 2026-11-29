// src/config/validateEnv.js
// Pure environment validation. No side effects.
// Returns { ok: boolean, errors: Array<{ field, message }> }.

const NUMERIC_FIELDS = ["PORT", "RATE_LIMIT_WINDOW_MINUTES", "RATE_LIMIT_MAX", "AUTH_RATE_LIMIT_MAX", "TRACKING_RATE_LIMIT_MAX"];

const BASE_REQUIRED = ["NODE_ENV", "PORT", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"];
const PRODUCTION_REQUIRED = [
  "MONGODB_URI",
  "COOKIE_SECRET",
  "CLIENT_ORIGIN",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD",
];
const TEST_REQUIRED = ["MONGODB_URI_TEST", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"];

function validateEnv(source, mode = "development") {
  const errors = [];

  const required = [...BASE_REQUIRED];
  if (mode === "production") required.push(...PRODUCTION_REQUIRED);
  if (mode === "test") required.push(...TEST_REQUIRED);
  if (mode === "development") required.push("MONGODB_URI");

  for (const key of required) {
    const value = source[key];
    if (value === undefined || value === null || String(value).trim() === "") {
      errors.push({ field: key, message: key + " is required in " + mode + " mode" });
    }
  }

  for (const key of NUMERIC_FIELDS) {
    const value = source[key];
    if (value === undefined || value === null || String(value).trim() === "") continue;
    if (!/^\d+$/.test(String(value))) {
      errors.push({ field: key, message: key + " must be a positive integer" });
    }
  }

  if (source.PORT !== undefined && source.PORT !== null && String(source.PORT).trim() !== "") {
    const port = parseInt(source.PORT, 10);
    if (Number.isNaN(port) || port < 1 || port > 65535) {
      errors.push({ field: "PORT", message: "PORT must be between 1 and 65535" });
    }
  }

  if (source.NODE_ENV && !["development", "test", "production"].includes(source.NODE_ENV)) {
    errors.push({ field: "NODE_ENV", message: "NODE_ENV must be development, test, or production" });
  }

  const minSecretLength = mode === "production" ? 32 : 16;
  for (const secretKey of ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET", "COOKIE_SECRET"]) {
    const value = source[secretKey];
    if (!value) continue;
    if (String(value).length < minSecretLength) {
      errors.push({
        field: secretKey,
        message: secretKey + " must be at least " + minSecretLength + " characters in " + mode,
      });
    }
  }

  if (source.JWT_ACCESS_SECRET && source.JWT_REFRESH_SECRET && source.JWT_ACCESS_SECRET === source.JWT_REFRESH_SECRET) {
    errors.push({
      field: "JWT_REFRESH_SECRET",
      message: "JWT_REFRESH_SECRET must differ from JWT_ACCESS_SECRET",
    });
  }

  if (source.MONGODB_URI && !String(source.MONGODB_URI).startsWith("mongodb")) {
    errors.push({ field: "MONGODB_URI", message: "MONGODB_URI must start with mongodb:// or mongodb+srv://" });
  }

  if (mode === "production" && source.NODE_ENV !== "production") {
    errors.push({ field: "NODE_ENV", message: "NODE_ENV must be 'production' when validating in production mode" });
  }

  return { ok: errors.length === 0, errors };
}

module.exports = { validateEnv };