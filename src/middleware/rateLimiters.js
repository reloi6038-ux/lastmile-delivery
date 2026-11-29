// src/middleware/rateLimiters.js
// express-rate-limit v7 instances.
// Tiers: global, auth, tracking, export.

const rateLimit = require("express-rate-limit");
const env = require("../config/env");

const windowMs = env.rateLimit.windowMinutes * 60 * 1000;

function makeLimiter({ max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => env.rateLimit.disabled,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        message: message || "Too many requests. Please try again later.",
      });
    },
  });
}

const globalLimiter = makeLimiter({
  max: env.rateLimit.max,
  message: "Too many requests from this IP. Please try again later.",
});

const authLimiter = makeLimiter({
  max: env.rateLimit.authMax,
  message: "Too many authentication attempts. Please try again in " + env.rateLimit.windowMinutes + " minutes.",
});

const trackingLimiter = makeLimiter({
  max: env.rateLimit.trackingMax,
  message: "Too many tracking lookups. Please try again later.",
});

// Dedicated export limiter: exports are heavier, throttle separately.
const exportLimiter = makeLimiter({
  max: 5,
  message: "Too many exports. Please wait before trying again.",
});

module.exports = { globalLimiter, authLimiter, trackingLimiter, exportLimiter };