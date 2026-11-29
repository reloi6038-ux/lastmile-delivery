// src/constants/roles.js
// Central role enum. Used by middleware, services, and models.

const ROLES = Object.freeze({
  ADMIN: "admin",
  VENDOR: "vendor",
  RIDER: "rider",
});

const ROLE_VALUES = Object.freeze(Object.values(ROLES));

module.exports = { ROLES, ROLE_VALUES };