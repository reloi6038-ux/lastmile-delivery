// tests/integration/admin.test.js
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const h = require("./_helper");

let adminJar;
let vendorJar;

before(async () => {
  await h.startServer();
  await h.wipeDb();
  await h.seedBasics();
  ({ jar: adminJar } = await h.login("testadmin@test.local", "AdminPass!2025"));
  ({ jar: vendorJar } = await h.login("testvendor@test.local", "VendorPass!2025"));
});

after(async () => {
  await h.wipeDb();
  await h.stopServer();
});

test("admin analytics overview returns all KPI sections", async () => {
  const res = await h.http("GET", "/admin/analytics/overview", { jar: adminJar });
  assert.equal(res.status, 200);
  const d = res.data.data;
  assert.ok(d.users);
  assert.ok(d.deliveries);
  assert.ok(d.riders);
  assert.ok(d.disputes);
  assert.ok(d.last30Days);
  assert.ok(Array.isArray(d.monthlyTrend));
});

test("admin analytics forbidden for non-admin", async () => {
  const res = await h.http("GET", "/admin/analytics/overview", { jar: vendorJar });
  assert.equal(res.status, 403);
});

test("rider verification writes audit log", async () => {
  const admin = await h.models.User.findOne({ email: "testadmin@test.local" });
  const rider = await h.models.User.findOne({ email: "testrider@test.local" });

  await h.http("PATCH", "/admin/riders/" + rider._id.toString() + "/verify", {
    jar: adminJar,
    body: { decision: "approved", notes: "test verify" },
  });

  const logs = await h.http("GET", "/admin/audit-logs?action=rider.verify", { jar: adminJar });
  assert.equal(logs.status, 200);
  assert.ok(logs.data.data.length >= 1);
  assert.equal(logs.data.data[0].action, "rider.verify");
});

test("CSV export returns CSV header and content-type", async () => {
  // Create a delivery first
  await h.http("POST", "/deliveries", {
    jar: vendorJar,
    body: {
      pickup: { address: "12 Allen Avenue, Ikeja", area: "Ikeja" },
      destination: { address: "45 Admiralty Way, Lekki", area: "Lekki", recipientName: "Tola Adeyemi", recipientPhone: "+2347011122334" },
      package: { description: "Test package", category: "other" },
      deliveryFee: 1000,
    },
  });

  const res = await h.http("GET", "/admin/deliveries/export.csv", { jar: adminJar });
  assert.equal(res.status, 200);
  const ct = res.headers.get("content-type") || "";
  assert.ok(ct.includes("text/csv"), "expected text/csv, got " + ct);
  assert.ok(typeof res.data === "string");
  assert.ok(res.data.startsWith("Tracking Reference,"));
});

test("CSV export forbidden for rider", async () => {
  const { jar: riderJar } = await h.login("testrider@test.local", "RiderPass!2025");
  const res = await h.http("GET", "/admin/deliveries/export.csv", { jar: riderJar });
  assert.equal(res.status, 403);
});