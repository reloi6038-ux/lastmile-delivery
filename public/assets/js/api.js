/* public/assets/js/api.js
   Central fetch wrapper. Cookies are httpOnly so credentials: "include" is required. */
(function () {
  const API_BASE = "/api/v1";

  async function request(method, path, body) {
    const opts = { method, headers: {}, credentials: "include" };
    if (body !== undefined) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }

    let res;
    try {
      res = await fetch(API_BASE + path, opts);
    } catch (err) {
      const e = new Error("Network error. Check your connection.");
      e.status = 0;
      throw e;
    }

    let data = null;
    const text = await res.text();
    try { data = text ? JSON.parse(text) : null; }
    catch (e) { data = { message: text }; }

    if (!res.ok) {
      const message = (data && data.message) || "Request failed (" + res.status + ")";
      const error = new Error(message);
      error.status = res.status;
      error.data = data;
      throw error;
    }
    return data;
  }

  window.API = {
    get:    (p)    => request("GET", p),
    post:   (p, b) => request("POST", p, b),
    patch:  (p, b) => request("PATCH", p, b),
    delete: (p)    => request("DELETE", p),
  };
})();