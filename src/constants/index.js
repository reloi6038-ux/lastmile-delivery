// src/constants/index.js
// Re-export everything so `require("../constants")` works from any file.

const roles = require("./roles");
const status = require("./status");

module.exports = {
  ...roles,
  ...status,
};