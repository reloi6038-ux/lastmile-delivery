// src/config/constants.js
// Non-secret, environment-independent constants shared across the app.

const COOKIE_NAMES = Object.freeze({
  ACCESS_TOKEN: "lmd_at",
  REFRESH_TOKEN: "lmd_rt",
});

function buildCookieOptions(isProduction) {
  const base = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "strict" : "lax",
    path: "/",
  };
  return {
    accessToken: { ...base, maxAge: 15 * 60 * 1000 },        // 15 minutes
    refreshToken: { ...base, maxAge: 7 * 24 * 60 * 60 * 1000 }, // 7 days
  };
}

const PAGINATION = Object.freeze({
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
});

const TRACKING_REF = Object.freeze({
  PREFIX: "LMD-",
  LENGTH: 6,
  ALPHABET: "23456789ABCDEFGHJKLMNPQRSTUVWXYZ",
});

const RECIPIENT_CONFIRMATION_CODE = Object.freeze({
  LENGTH: 6,
  // Numeric only — easy for the recipient to read aloud.
  ALPHABET: "0123456789",
});

const PLATFORM_DEFAULTS = Object.freeze({
  DEFAULT_DELIVERY_FEE: 1500,        // NGN
  CANCELLATION_WINDOW_MINUTES: 15,
  AUTO_CONFIRM_DELIVERY_HOURS: 72,   // vendor auto-confirm after delivery
});

module.exports = {
  COOKIE_NAMES,
  buildCookieOptions,
  PAGINATION,
  TRACKING_REF,
  RECIPIENT_CONFIRMATION_CODE,
  PLATFORM_DEFAULTS,
};