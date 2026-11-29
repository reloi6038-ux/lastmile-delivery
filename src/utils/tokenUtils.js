// src/utils/tokenUtils.js
// Signs, verifies, and rotates JWTs; sets and clears auth cookies.

const jwt = require("jsonwebtoken");
const env = require("../config/env");
const { COOKIE_NAMES, buildCookieOptions } = require("../config/constants");

function signAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, email: user.email },
    env.jwt.accessSecret,
    { expiresIn: env.jwt.accessExpires }
  );
}

function signRefreshToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.jwt.refreshSecret,
    { expiresIn: env.jwt.refreshExpires }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.accessSecret);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwt.refreshSecret);
}

function setAuthCookies(res, accessToken, refreshToken) {
  const opts = buildCookieOptions(env.isProduction);
  res.cookie(COOKIE_NAMES.ACCESS_TOKEN, accessToken, opts.accessToken);
  res.cookie(COOKIE_NAMES.REFRESH_TOKEN, refreshToken, opts.refreshToken);
}

function clearAuthCookies(res) {
  const opts = buildCookieOptions(env.isProduction);
  // Clear without maxAge by setting an empty value + immediate expiry.
  res.clearCookie(COOKIE_NAMES.ACCESS_TOKEN, { ...opts.accessToken, maxAge: undefined });
  res.clearCookie(COOKIE_NAMES.REFRESH_TOKEN, { ...opts.refreshToken, maxAge: undefined });
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  setAuthCookies,
  clearAuthCookies,
};