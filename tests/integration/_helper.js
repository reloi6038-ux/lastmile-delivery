// tests/integration/_helper.js
// Shared setup for integration tests: spins up the app on an ephemeral port,
// uses the .env.test DB, seeds fixtures, and cleans up.

process.env.NODE_ENV = "test";
require("dotenv").config({ path: ".env.test" });

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// Resolve the test URI BEFORE requiring anything that reads env.js.
if (!process.env.MONGODB_URI_TEST) {
  throw new Error("MONGODB_URI_TEST is not set. Create .env.test first.");
}
// env.js picks MONGODB_URI_TEST in test mode, but if code uses MONGODB_URI we ensure it's set.
process.env.MONGODB_URI = process.env.MONGODB_URI_TEST;

const app = require("../../src/app");
const models = require("../../src/models");

let server;
let baseUrl;

async function startServer() {
  if (server) return baseUrl;
  await new Promise((resolve, reject) => {
    server = app.listen(0, "127.0.0.1", (err) => {
      if (err) return reject(err);
      const addr = server.address();
      baseUrl = "http://127.0.0.1:" + addr.port + "/api/v1";
      resolve();
    });
  });

  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI_TEST, { serverSelectionTimeoutMS: 10000 });
  }

  return baseUrl;
}

async function stopServer() {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
    server = null;
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

async function wipeDb() {
  const names = Object.keys(mongoose.connection.collections);
  for (const name of names) {
    // eslint-disable-next-line no-await-in-loop
    await mongoose.connection.collection(name).deleteMany({});
  }
}

// Cookie jar per role — simple Map of Set-Cookie header value.
function makeJar() {
  const jar = new Map();
  return {
    update(setCookieHeaders) {
      const list = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders].filter(Boolean);
      for (const line of list) {
        const [pair] = String(line).split(";");
        const [name, value] = pair.split("=");
        if (name && value !== undefined) jar.set(name.trim(), value);
      }
    },
    header() {
      return Array.from(jar.entries()).map(([k, v]) => k + "=" + v).join("; ");
    },
    raw() {
      return jar;
    },
    clear() {
      jar.clear();
    },
  };
}

async function http(method, path, { body, jar, headers = {} } = {}) {
  const cookieHeader = jar ? jar.header() : "";
  const finalHeaders = {
    ...headers,
  };
  if (body !== undefined) finalHeaders["Content-Type"] = "application/json";
  if (cookieHeader) finalHeaders["Cookie"] = cookieHeader;

  const res = await fetch(baseUrl + path, {
    method,
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Capture cookies
  if (jar) {
    const setCookie = res.headers.getSetCookie
      ? res.headers.getSetCookie()
      : res.headers.get("set-cookie");
    if (setCookie) jar.update(setCookie);
  }

  let data = null;
  const text = await res.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch (_e) {
    data = text;
  }
  return { status: res.status, headers: res.headers, data };
}

// ---- Fixtures ----
async function createUser({ email, password, role, fullName }) {
  const hashed = await bcrypt.hash(password, 4); // low rounds for speed
  const user = await models.User.create({ email, password: hashed, role, fullName });
  // Prevent double-hash in any future save via pre-save — we bypass with updateOne:
  await models.User.updateOne({ _id: user._id }, { $set: { password: hashed } });
  return user;
}

async function seedBasics() {
  const admin = await createUser({
    email: "testadmin@test.local",
    password: "AdminPass!2025",
    role: "admin",
    fullName: "Test Admin",
  });
  const vendor = await createUser({
    email: "testvendor@test.local",
    password: "VendorPass!2025",
    role: "vendor",
    fullName: "Test Vendor",
  });
  const rider = await createUser({
    email: "testrider@test.local",
    password: "RiderPass!2025",
    role: "rider",
    fullName: "Test Rider",
  });

  await models.VendorProfile.create({ userId: vendor._id, businessName: "Test Store" });
  await models.RiderProfile.create({
    userId: rider._id,
    verificationStatus: "approved",
    availability: "available",
  });

  return { admin, vendor, rider };
}

async function login(email, password) {
  const jar = makeJar();
  const res = await http("POST", "/auth/login", { body: { email, password }, jar });
  return { res, jar };
}

module.exports = {
  startServer,
  stopServer,
  wipeDb,
  http,
  makeJar,
  seedBasics,
  login,
  models,
};