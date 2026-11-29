// tests/integration/auth.test.js
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const h = require("./_helper");

before(async () => {
  await h.startServer();
  await h.wipeDb();
});

after(async () => {
  await h.wipeDb();
  await h.stopServer();
});

test("register vendor → login → /users/me", async () => {
  const email = "v1@test.local";
  const reg = await h.http("POST", "/auth/register/vendor", {
    body: { email, password: "VPass!2025", fullName: "V One", phone: "+2348012340000", businessName: "V1 Store" },
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.success, true);

  const { res, jar } = await h.login(email, "VPass!2025");
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  assert.ok(res.data.data.user._id);

  const me = await h.http("GET", "/users/me", { jar });
  assert.equal(me.status, 200);
  assert.equal(me.data.data.user.email, email);
  assert.equal(me.data.data.user.password, undefined);
  assert.equal(me.data.data.user.passwordChangedAt, undefined);
});

test("register duplicate email → 409", async () => {
  const email = "dup@test.local";
  const body = { email, password: "VPass!2025", fullName: "Dup", businessName: "Dup Store" };
  const first = await h.http("POST", "/auth/register/vendor", { body });
  assert.equal(first.status, 201);
  const second = await h.http("POST", "/auth/register/vendor", { body });
  assert.equal(second.status, 409);
});

test("login invalid credentials → 401", async () => {
  const res = await h.http("POST", "/auth/login", {
    body: { email: "nobody@test.local", password: "Wrong" },
  });
  assert.equal(res.status, 401);
  assert.equal(res.data.message, "Invalid email or password");
});

test("unauthenticated /users/me → 401", async () => {
  const res = await h.http("GET", "/users/me");
  assert.equal(res.status, 401);
});

test("logout clears cookies; /users/me → 401", async () => {
  const email = "logout@test.local";
  await h.http("POST", "/auth/register/vendor", {
    body: { email, password: "LPass!2025", fullName: "Log Out", businessName: "L" },
  });
  const { jar } = await h.login(email, "LPass!2025");
  const lo = await h.http("POST", "/auth/logout", { jar });
  assert.equal(lo.status, 200);
  jar.clear();
  const me = await h.http("GET", "/users/me", { jar });
  assert.equal(me.status, 401);
});

test("password change invalidates old token", async () => {
  const email = "pw@test.local";
  await h.http("POST", "/auth/register/vendor", {
    body: { email, password: "PwPass!2025", fullName: "Pw", businessName: "Pw" },
  });
  const { jar } = await h.login(email, "PwPass!2025");

  const change = await h.http("PATCH", "/auth/change-password", {
    jar,
    body: { currentPassword: "PwPass!2025", newPassword: "PwPass!2026" },
  });
  assert.equal(change.status, 200);

  // Old session should fail
  const me1 = await h.http("GET", "/users/me", { jar });
  assert.equal(me1.status, 401);

  // Old password should fail
  const oldLogin = await h.http("POST", "/auth/login", {
    body: { email, password: "PwPass!2025" },
  });
  assert.equal(oldLogin.status, 401);

  // New password works
  const newLogin = await h.http("POST", "/auth/login", {
    body: { email, password: "PwPass!2026" },
  });
  assert.equal(newLogin.status, 200);
});

test("forgot/reset password flow", async () => {
  const email = "forgot@test.local";
  await h.http("POST", "/auth/register/vendor", {
    body: { email, password: "FPass!2025", fullName: "F", businessName: "F" },
  });

  const forgot = await h.http("POST", "/auth/forgot-password", { body: { email } });
  assert.equal(forgot.status, 200);
  assert.equal(forgot.data.data.delivered, true);
  assert.ok(forgot.data.data.devToken, "devToken should be returned in development");

  const token = forgot.data.data.devToken;
  const reset = await h.http("POST", "/auth/reset-password", {
    body: { token, newPassword: "NewFPass!2025" },
  });
  assert.equal(reset.status, 200);

  const login = await h.http("POST", "/auth/login", {
    body: { email, password: "NewFPass!2025" },
  });
  assert.equal(login.status, 200);

  // Reset token must be single-use
  const reuse = await h.http("POST", "/auth/reset-password", {
    body: { token, newPassword: "AnotherPass!2025" },
  });
  assert.equal(reuse.status, 400);
});

test("forgot-password for unknown email does not reveal existence", async () => {
  const res = await h.http("POST", "/auth/forgot-password", { body: { email: "ghost@test.local" } });
  assert.equal(res.status, 200);
  assert.equal(res.data.data.delivered, false);
  assert.equal(res.data.data.devToken, undefined);
});