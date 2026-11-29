// src/utils/pick.js
// Returns a new object containing only the allowed keys.
// Prevents mass-assignment vulnerabilities.

function pick(source = {}, keys = []) {
  const out = {};
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      out[key] = source[key];
    }
  }
  return out;
}

module.exports = pick;