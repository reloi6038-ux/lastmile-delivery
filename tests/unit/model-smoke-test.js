// tests/unit/model-smoke-test.js
// Phase 6 smoke test: validates all model schemas + unique indexes against Atlas.
// Run with: node tests/unit/model-smoke-test.js
// Uses a separate scratch DB and drops it at the end.

require("dotenv").config({ path: ".env" });

const mongoose = require("mongoose");

const base = process.env.MONGODB_URI;
if (!base) {
  console.error("MONGODB_URI not set");
  process.exit(1);
}

// Swap DB name for scratch DB so we don't touch real data.
const scratchDb = "last_mile_model_test";
const scratchUri = base.replace(/\/[^/?]+(\?|$)/, "/" + scratchDb + "$1");

const models = require("../../src/models");
const { ROLES } = require("../../src/constants/roles");
const {
  RIDER_VERIFICATION,
  RIDER_AVAILABILITY,
  DELIVERY_STATUS,
  PAYMENT_STATUS,
  NOTIFICATION_TYPE,
} = require("../../src/constants/status");

async function main() {
  console.log("Connecting to scratch DB…");
  await mongoose.connect(scratchUri, { serverSelectionTimeoutMS: 10000 });
  console.log("Connected to", mongoose.connection.name);

  // Drop scratch DB before running to guarantee clean state.
  await mongoose.connection.dropDatabase();
  console.log("Dropped scratch DB (clean slate)");

  // 1) syncIndexes — this is the real schema+index validation.
  for (const [name, model] of Object.entries(models)) {
    await model.syncIndexes();
    console.log("  [indexes ok]", name);
  }

  // 2) Insert one doc per model.
  const adminUser = await models.User.create({
    email: "admin+smoke@test.local",
    password: "SmokeTest!2025",
    role: ROLES.ADMIN,
    fullName: "Smoke Admin",
  });
  console.log("  [insert ok] User (admin) _id=" + adminUser._id);

  const vendorUser = await models.User.create({
    email: "vendor+smoke@test.local",
    password: "SmokeTest!2025",
    role: ROLES.VENDOR,
    fullName: "Smoke Vendor",
    phone: "+2348012345678",
  });
  console.log("  [insert ok] User (vendor)");

  const riderUser = await models.User.create({
    email: "rider+smoke@test.local",
    password: "SmokeTest!2025",
    role: ROLES.RIDER,
    fullName: "Smoke Rider",
    phone: "+2348098765432",
  });
  console.log("  [insert ok] User (rider)");

  const vendorProfile = await models.VendorProfile.create({
    userId: vendorUser._id,
    businessName: "Smoke Fashion Hub",
  });
  console.log("  [insert ok] VendorProfile");

  const riderProfile = await models.RiderProfile.create({
    userId: riderUser._id,
    verificationStatus: RIDER_VERIFICATION.APPROVED,
    availability: RIDER_AVAILABILITY.AVAILABLE,
    vehicle: { type: "motorcycle", model: "Bajaj Boxer", registrationNumber: "ABC-123-XY" },
  });
  console.log("  [insert ok] RiderProfile");

  const delivery = await models.DeliveryRequest.create({
    trackingReference: "LMD-SMK01A",
    vendorId: vendorUser._id,
    pickup: { address: "12 Allen Avenue, Ikeja", area: "Ikeja" },
    destination: {
      address: "45 Admiralty Way, Lekki",
      area: "Lekki Phase 1",
      recipientName: "Test Recipient",
      recipientPhone: "+2347011122334",
    },
    package: { description: "Two T-shirts", category: "clothing", sizeOrWeight: "0.5kg" },
    deliveryFee: 1500,
    paymentOnArrival: true,
    status: DELIVERY_STATUS.PENDING,
    recipientConfirmationCode: "123456",
  });
  console.log("  [insert ok] DeliveryRequest");

  await models.DeliveryActivity.create({
    deliveryRequestId: delivery._id,
    actorUserId: vendorUser._id,
    actorRole: "vendor",
    status: DELIVERY_STATUS.PENDING,
    note: "Delivery created",
  });
  console.log("  [insert ok] DeliveryActivity");

  await models.Notification.create({
    userId: vendorUser._id,
    type: NOTIFICATION_TYPE.DELIVERY_CREATED,
    title: "Delivery created",
    message: "Tracking LMD-SMK01A created successfully.",
    relatedEntity: { kind: "delivery", id: delivery._id },
  });
  console.log("  [insert ok] Notification");

  const review = await models.Review.create({
    deliveryId: delivery._id,
    vendorId: vendorUser._id,
    riderId: riderUser._id,
    rating: 5,
    feedback: "Great job",
  });
  console.log("  [insert ok] Review");

  await models.Dispute.create({
    deliveryId: delivery._id,
    raisedByUserId: vendorUser._id,
    raisedByRole: "vendor",
    category: "late_delivery",
    description: "Delivery was 2 hours late",
  });
  console.log("  [insert ok] Dispute");

  await models.PasswordResetToken.create({
    userId: vendorUser._id,
    tokenHash: "smokehash123",
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
  console.log("  [insert ok] PasswordResetToken");

  await models.AuditLog.create({
    actorUserId: adminUser._id,
    actorRole: "admin",
    action: "smoke_test",
    description: "Phase 6 smoke test",
  });
  console.log("  [insert ok] AuditLog");

  await models.PlatformSettings.create({
    defaultDeliveryFee: 1500,
    cancellationWindowMinutes: 15,
    updatedBy: adminUser._id,
  });
  console.log("  [insert ok] PlatformSettings");

  // 3) Duplicate-prevention checks.
  let dupCount = 0;

  try {
    await models.User.create({
      email: "admin+smoke@test.local",
      password: "SmokeTest!2025",
      role: ROLES.ADMIN,
      fullName: "Duplicate Admin",
    });
    console.log("  [FAIL] Duplicate email accepted — UNIQUE INDEX MISSING");
    dupCount += 1;
  } catch (err) {
    if (err.code === 11000) console.log("  [dup-ok] Duplicate email rejected");
    else { console.log("  [FAIL] Unexpected error on duplicate email:", err.message); dupCount += 1; }
  }

  try {
    await models.DeliveryRequest.create({
      trackingReference: "LMD-SMK01A",
      vendorId: vendorUser._id,
      pickup: { address: "X" },
      destination: { address: "Y", recipientName: "R", recipientPhone: "+2347011122334" },
      package: { description: "X", category: "other" },
      deliveryFee: 1000,
      recipientConfirmationCode: "654321",
    });
    console.log("  [FAIL] Duplicate trackingReference accepted");
    dupCount += 1;
  } catch (err) {
    if (err.code === 11000) console.log("  [dup-ok] Duplicate trackingReference rejected");
    else { console.log("  [FAIL] Unexpected error on duplicate tracking:", err.message); dupCount += 1; }
  }

  try {
    await models.Review.create({
      deliveryId: delivery._id,
      vendorId: vendorUser._id,
      riderId: riderUser._id,
      rating: 4,
      feedback: "Duplicate",
    });
    console.log("  [FAIL] Duplicate review accepted");
    dupCount += 1;
  } catch (err) {
    if (err.code === 11000) console.log("  [dup-ok] Duplicate review rejected");
    else { console.log("  [FAIL] Unexpected error on duplicate review:", err.message); dupCount += 1; }
  }

  try {
    await models.PlatformSettings.create({ defaultDeliveryFee: 2000 });
    console.log("  [FAIL] Duplicate PlatformSettings singleton accepted");
    dupCount += 1;
  } catch (err) {
    if (err.code === 11000) console.log("  [dup-ok] PlatformSettings singleton enforced");
    else { console.log("  [FAIL] Unexpected error on singleton:", err.message); dupCount += 1; }
  }

  // 4) toJSON strips sensitive fields.
  const userJson = vendorUser.toJSON();
  if (userJson.password !== undefined) {
    console.log("  [FAIL] User toJSON exposes password");
    dupCount += 1;
  } else {
    console.log("  [json-ok] User toJSON strips password");
  }

  const deliveryJson = delivery.toJSON();
  if (deliveryJson.recipientConfirmationCode !== undefined) {
    console.log("  [FAIL] Delivery toJSON exposes recipientConfirmationCode");
    dupCount += 1;
  } else {
    console.log("  [json-ok] Delivery toJSON strips recipientConfirmationCode");
  }

  // 5) Cleanup.
  await mongoose.connection.dropDatabase();
  console.log("Dropped scratch DB (cleanup)");

  await mongoose.disconnect();

  if (dupCount > 0) {
    console.error("\nSMOKE TEST FAILED: " + dupCount + " issue(s)");
    process.exit(1);
  }
  console.log("\nAll model smoke tests passed.");
  process.exit(0);
}

main().catch((err) => {
  console.error("SMOKE TEST CRASHED:", err);
  mongoose.disconnect().finally(() => process.exit(1));
});