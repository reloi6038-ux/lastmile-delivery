// src/utils/generateTrackingRef.js
// Human-readable tracking reference: LMD-XXXXXX
// Uses an unambiguous alphabet (no 0/O/1/I) so users can read it aloud.

const crypto = require("crypto");

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function generateTrackingRef(length = 6) {
  let out = "";
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return "LMD-" + out;
}

module.exports = generateTrackingRef;