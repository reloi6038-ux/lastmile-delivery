// tests/integration/deliveries.test.js
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const h = require("./_helper");

let admin;
let vendor;
let rider;
let adminJar;
let vendorJar;
let riderJar;

before(async () => {
  await h.startServer();
  await h.wipeDb();
  ({ admin, vendor, rider } = await h.seedBasics());
  ({ jar: adminJar } = await h.login("testadmin@test.local", "AdminPass!2025"));
  ({ jar: vendorJar } = await h.login("testvendor@test.local", "VendorPass!2025"));
  ({ jar: riderJar } = await h.login("testrider@test.local", "RiderPass!2025"));
});

after(async () => {
  await h.wipeDb();
  await h.stopServer();
});

function payload(overrides = {}) {
  return {
    pickup: { address: "12 Allen Avenue, Ikeja", area: "Ikeja" },
    destination: { address: "45 Admiralty Way, Lekki", area: "Lekki", recipientName: "Tola Adeyemi", recipientPhone: "+2347011122334" },
    package: { description: "Test package", category: "other" },
    deliveryFee: 1000,
    ...overrides,
  };
}

test("vendor creates delivery → returns trackingReference", async () => {
  const res = await h.http("POST", "/deliveries", { jar: vendorJar, body: payload() });
  assert.equal(res.status, 201);
  assert.equal(res.data.success, true);
  assert.ok(res.data.data.trackingReference.startsWith("LMD-"));
  assert.equal(res.data.data.status, "pending");
  assert.equal(res.data.data.recipientConfirmationCode, undefined);
});

test("invalid payload → 400 with field errors", async () => {
  const res = await h.http("POST", "/deliveries", {
    jar: vendorJar,
    body: { pickup: { address: "short" }, destination: { address: "ok", recipientName: "R", recipientPhone: "bad" }, package: { description: "", category: "bogus" }, deliveryFee: -1 },
  });
  assert.equal(res.status, 400);
  assert.ok(Array.isArray(res.data.errors));
  assert.ok(res.data.errors.length >= 3);
});

test("rider cannot create delivery → 403", async () => {
  const res = await h.http("POST", "/deliveries", { jar: riderJar, body: payload() });
  assert.equal(res.status, 403);
});

test("vendor cannot see another vendor's delivery → 403", async () => {
  const create = await h.http("POST", "/deliveries", { jar: vendorJar, body: payload() });
  const id = create.data.data._id;

  // Register a second vendor
  const email = "v2-" + Date.now() + "@test.local";
  await h.http("POST", "/auth/register/vendor", {
    body: { email, password: "V2Pass!2025", fullName: "V Two", businessName: "V2" },
  });
  const { jar: v2Jar } = await h.login(email, "V2Pass!2025");

  const res = await h.http("GET", "/deliveries/" + id, { jar: v2Jar });
  assert.equal(res.status, 403);
});

test("full lifecycle: create → assign → accept → picked_up → in_transit → delivered", async () => {
  const create = await h.http("POST", "/deliveries", { jar: vendorJar, body: payload() });
  const id = create.data.data._id;
  const tracking = create.data.data.trackingReference;

  const assign = await h.http("POST", "/admin/assignments/" + id + "/assign", {
    jar: adminJar,
    body: { riderId: rider._id.toString() },
  });
  assert.equal(assign.status, 200);
  assert.equal(assign.data.data.status, "assigned");

  const acc = await h.http("PATCH", "/deliveries/" + id + "/status", {
    jar: riderJar,
    body: { action: "accept" },
  });
  assert.equal(acc.status, 200);
  assert.equal(acc.data.data.status, "accepted");

  const pu = await h.http("PATCH", "/deliveries/" + id + "/status", {
    jar: riderJar,
    body: { action: "picked_up" },
  });
  assert.equal(pu.status, 200);

  const it = await h.http("PATCH", "/deliveries/" + id + "/status", {
    jar: riderJar,
    body: { action: "in_transit" },
  });
  assert.equal(it.status, 200);

  // Get recipient code as vendor
  const code = await h.http("GET", "/deliveries/" + id + "/recipient-code", { jar: vendorJar });
  assert.equal(code.status, 200);

  const wrong = await h.http("PATCH", "/deliveries/" + id + "/status", {
    jar: riderJar,
    body: { action: "delivered", code: "000000" },
  });
  assert.equal(wrong.status, 400);

  const del = await h.http("PATCH", "/deliveries/" + id + "/status", {
    jar: riderJar,
    body: { action: "delivered", code: code.data.data.recipientConfirmationCode },
  });
  assert.equal(del.status, 200);
  assert.equal(del.data.data.status, "delivered");

  // Timeline
  const tl = await h.http("GET", "/deliveries/" + id + "/timeline", { jar: vendorJar });
  assert.equal(tl.status, 200);
  const statuses = tl.data.data.events.map((e) => e.status);
  assert.deepEqual(statuses, ["pending", "assigned", "accepted", "picked_up", "in_transit", "delivered"]);

  // Tracking public — no auth
  const trk = await h.http("GET", "/tracking/" + tracking);
  assert.equal(trk.status, 200);
  assert.equal(trk.data.data.status, "delivered");
});

test("assign requires approved+available rider", async () => {
  // Unapprove the rider
  await h.http("PATCH", "/admin/riders/" + rider._id.toString() + "/verify", {
    jar: adminJar,
    body: { decision: "rejected", notes: "test" },
  });

  const create = await h.http("POST", "/deliveries", { jar: vendorJar, body: payload() });
  const id = create.data.data._id;

  const assign = await h.http("POST", "/admin/assignments/" + id + "/assign", {
    jar: adminJar,
    body: { riderId: rider._id.toString() },
  });
  assert.equal(assign.status, 403);

  // Restore for future tests
  await h.http("PATCH", "/admin/riders/" + rider._id.toString() + "/verify", {
    jar: adminJar,
    body: { decision: "approved" },
  });
  await h.http("PATCH", "/rider/availability", { jar: riderJar, body: { availability: "available" } });
});