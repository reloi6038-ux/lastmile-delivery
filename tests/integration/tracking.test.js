// tests/integration/tracking.test.js
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const h = require("./_helper");

let vendorJar;
let tracking;

before(async () => {
  await h.startServer();
  await h.wipeDb();
  await h.seedBasics();
  ({ jar: vendorJar } = await h.login("testvendor@test.local", "VendorPass!2025"));

  const res = await h.http("POST", "/deliveries", {
    jar: vendorJar,
    body: {
      pickup: { address: "12 Allen Avenue, Ikeja", area: "Ikeja" },
      destination: { address: "45 Admiralty Way, Lekki", area: "Lekki", recipientName: "Tola Adeyemi", recipientPhone: "+2347011122334" },
      package: { description: "Test package", category: "clothing" },
      deliveryFee: 1000,
    },
  });
  tracking = res.data.data.trackingReference;
});

after(async () => {
  await h.wipeDb();
  await h.stopServer();
});

test("public tracking returns redacted data", async () => {
  const res = await h.http("GET", "/tracking/" + tracking);
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);

  const data = res.data.data;
  assert.equal(data.trackingReference, tracking);
  assert.equal(data.status, "pending");
  assert.equal(data.pickupArea, "Ikeja");
  assert.equal(data.destinationArea, "Lekki");
  assert.equal(data.packageCategory, "clothing");

  // No PII
  const json = JSON.stringify(data);
  assert.ok(!json.includes("Allen Avenue"), "address must not leak");
  assert.ok(!json.includes("Admiralty"), "address must not leak");
  assert.ok(!json.includes("Tola"), "name must not leak");
  assert.ok(!json.includes("+2347011122334"), "phone must not leak");
  assert.ok(!json.includes("vendorId"), "vendorId must not leak");
  assert.ok(!json.includes("recipientConfirmationCode"), "code must not leak");
});

test("malformed reference → 400", async () => {
  const res = await h.http("GET", "/tracking/not-a-ref");
  assert.equal(res.status, 400);
  assert.equal(res.data.message, "Invalid tracking reference format");
});

test("unknown reference → 404", async () => {
  const res = await h.http("GET", "/tracking/LMD-ZZZZZZ");
  assert.equal(res.status, 404);
  assert.equal(res.data.message, "Tracking reference not found");
});

test("case-insensitive lookup", async () => {
  const lower = tracking.toLowerCase();
  const res = await h.http("GET", "/tracking/" + lower);
  assert.equal(res.status, 200);
  assert.equal(res.data.data.trackingReference, tracking);
});