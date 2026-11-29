// src/jobs/seedAdmin.js
// One-shot script to create the first admin from ADMIN_EMAIL/ADMIN_PASSWORD.
// Idempotent: does nothing if an admin with that email already exists.

const { User } = require("../models");
const { connectDatabase, disconnectDatabase } = require("../config/db");
const { ROLES } = require("../constants/roles");
const env = require("../config/env");
const logger = require("../config/logger");

async function main() {
  await connectDatabase();

  const existing = await User.findOne({ email: env.admin.email.toLowerCase() });
  if (existing) {
    logger.info("[seedAdmin] Admin already exists: " + env.admin.email);
    await disconnectDatabase();
    return;
  }

  const admin = await User.create({
    email: env.admin.email.toLowerCase(),
    password: env.admin.password,
    role: ROLES.ADMIN,
    fullName: env.admin.name,
    emailVerified: true,
  });

  logger.info("[seedAdmin] Admin created: " + admin.email);
  await disconnectDatabase();
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error("[seedAdmin] Failed", { error: err.message });
      process.exit(1);
    });
}

module.exports = { main };