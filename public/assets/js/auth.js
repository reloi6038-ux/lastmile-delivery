/* public/assets/js/auth.js
   Handles login, register (vendor/rider), forgot-password, and reset-password. */

(function () {
  const POST_LOGIN_REDIRECTS = {
    vendor: "/vendor/dashboard",
    rider: "/rider/dashboard",
    admin: "/admin/dashboard",
  };

  function setError(inputId, message) {
    const errorEl = document.getElementById(inputId + "-error");
    const input = document.getElementById(inputId);
    if (errorEl) { errorEl.textContent = message; errorEl.classList.add("visible"); }
    if (input) input.classList.add("error");
  }

  function clearAllErrors(form) {
    form.querySelectorAll(".form-error").forEach(function (el) { el.classList.remove("visible"); });
    form.querySelectorAll(".form-input, .form-select, .form-textarea").forEach(function (el) { el.classList.remove("error"); });
  }

  function setSubmitting(btn, submitting) {
    if (!btn) return;
    if (submitting) {
      btn.dataset.originalText = btn.textContent;
      btn.textContent = "Please wait…";
      btn.disabled = true;
    } else {
      btn.textContent = btn.dataset.originalText || btn.textContent;
      btn.disabled = false;
    }
  }

  function getQuery(name) {
    return new URLSearchParams(location.search).get(name);
  }

  function redirectAfterLogin(role, name) {
    // Route each role to its correct post-login destination.
    // All three dashboards now exist (Phases 21, 22, 23).
    if (role === "vendor") {
      window.location.href = "/vendor/dashboard";
      return;
    }
    if (role === "rider") {
      window.location.href = "/rider/dashboard";
      return;
    }
    if (role === "admin") {
      window.location.href = "/admin/dashboard";
      return;
    }
    // Unknown role → fallback to home with a toast.
    const query = new URLSearchParams({
      login: "success",
      name: name || "",
      role: role || "",
    }).toString();
    window.location.href = "/?" + query;
  }

  // ---------- Login ----------
  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      clearAllErrors(loginForm);
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      let ok = true;
      if (!window.Validators.isEmail(email)) { setError("email", "Enter a valid email"); ok = false; }
      if (!password) { setError("password", "Password is required"); ok = false; }
      if (!ok) return;

      const btn = loginForm.querySelector("button[type=submit]");
      setSubmitting(btn, true);
      try {
        const res = await window.API.post("/auth/login", { email, password });
        window.UI.toast("Login successful", "success");
        redirectAfterLogin(res.data.user.role, res.data.user.fullName);
      } catch (err) {
        window.UI.toast(err.message, "error");
        if (err.status === 401) setError("password", "Invalid email or password");
      } finally {
        setSubmitting(btn, false);
      }
    });
  }

  // ---------- Register vendor ----------
  const vendorForm = document.getElementById("register-vendor-form");
  if (vendorForm) {
    vendorForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      clearAllErrors(vendorForm);
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      const fullName = document.getElementById("fullName").value.trim();
      const phone = document.getElementById("phone").value.trim();
      const businessName = document.getElementById("businessName").value.trim();

      let ok = true;
      if (!window.Validators.isEmail(email)) { setError("email", "Enter a valid email"); ok = false; }
      if (!window.Validators.isStrongPassword(password)) { setError("password", "Password must be at least 8 characters"); ok = false; }
      if (fullName.length < 2) { setError("fullName", "Enter your full name"); ok = false; }
      if (phone && !window.Validators.isPhone(phone)) { setError("phone", "Enter a valid phone number"); ok = false; }
      if (businessName.length < 2) { setError("businessName", "Enter your business name"); ok = false; }
      if (!ok) return;

      const btn = vendorForm.querySelector("button[type=submit]");
      setSubmitting(btn, true);
      try {
        await window.API.post("/auth/register/vendor", {
          email, password, fullName, phone: phone || undefined, businessName,
        });
        window.UI.toast("Account created! Logging you in…", "success");
        const loginRes = await window.API.post("/auth/login", { email, password });
        redirectAfterLogin(loginRes.data.user.role, loginRes.data.user.fullName);
      } catch (err) {
        window.UI.toast(err.message, "error");
        if (err.status === 409) setError("email", "This email is already registered");
      } finally {
        setSubmitting(btn, false);
      }
    });
  }

  // ---------- Register rider ----------
  const riderForm = document.getElementById("register-rider-form");
  if (riderForm) {
    riderForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      clearAllErrors(riderForm);
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      const fullName = document.getElementById("fullName").value.trim();
      const phone = document.getElementById("phone").value.trim();

      let ok = true;
      if (!window.Validators.isEmail(email)) { setError("email", "Enter a valid email"); ok = false; }
      if (!window.Validators.isStrongPassword(password)) { setError("password", "Password must be at least 8 characters"); ok = false; }
      if (fullName.length < 2) { setError("fullName", "Enter your full name"); ok = false; }
      if (!phone) { setError("phone", "Phone is required for riders"); ok = false; }
      else if (!window.Validators.isPhone(phone)) { setError("phone", "Enter a valid phone number"); ok = false; }
      if (!ok) return;

      const btn = riderForm.querySelector("button[type=submit]");
      setSubmitting(btn, true);
      try {
        await window.API.post("/auth/register/rider", { email, password, fullName, phone });
        window.UI.toast("Rider account created. Verification pending.", "success");
        const loginRes = await window.API.post("/auth/login", { email, password });
        redirectAfterLogin(loginRes.data.user.role, loginRes.data.user.fullName);
      } catch (err) {
        window.UI.toast(err.message, "error");
        if (err.status === 409) setError("email", "This email is already registered");
      } finally {
        setSubmitting(btn, false);
      }
    });
  }

  // ---------- Forgot password ----------
  const forgotForm = document.getElementById("forgot-form");
  if (forgotForm) {
    forgotForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      clearAllErrors(forgotForm);
      const email = document.getElementById("email").value.trim();
      if (!window.Validators.isEmail(email)) { setError("email", "Enter a valid email"); return; }

      const btn = forgotForm.querySelector("button[type=submit]");
      setSubmitting(btn, true);
      try {
        const res = await window.API.post("/auth/forgot-password", { email });
        const successEl = document.getElementById("forgot-success");
        if (successEl) successEl.classList.remove("hidden");
        if (res.data && res.data.devToken) {
          // Development only — backend returns the raw token
          console.log("Reset token (dev only):", res.data.devToken);
          const link = document.getElementById("dev-reset-link");
          if (link) {
            link.href = "/pages/reset-password?token=" + encodeURIComponent(res.data.devToken);
            link.classList.remove("hidden");
          }
          window.UI.toast("Reset link ready (dev mode).", "info");
        }
      } catch (err) {
        window.UI.toast(err.message, "error");
      } finally {
        setSubmitting(btn, false);
      }
    });
  }

  // ---------- Reset password ----------
  const resetForm = document.getElementById("reset-form");
  if (resetForm) {
    const token = getQuery("token");
    const tokenInput = document.getElementById("reset-token");
    if (tokenInput) tokenInput.value = token || "";
    if (!token) window.UI.toast("No reset token found in URL.", "error");

    resetForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      clearAllErrors(resetForm);
      const newPassword = document.getElementById("newPassword").value;
      const confirm = document.getElementById("confirmPassword").value;
      let ok = true;
      if (!window.Validators.isStrongPassword(newPassword)) { setError("newPassword", "Password must be at least 8 characters"); ok = false; }
      if (newPassword !== confirm) { setError("confirmPassword", "Passwords do not match"); ok = false; }
      if (!ok) return;

      const btn = resetForm.querySelector("button[type=submit]");
      setSubmitting(btn, true);
      try {
        await window.API.post("/auth/reset-password", { token: tokenInput.value, newPassword });
        window.UI.toast("Password updated. Redirecting to login…", "success");
        setTimeout(function () { window.location.href = "/pages/login"; }, 1200);
      } catch (err) {
        window.UI.toast(err.message, "error");
      } finally {
        setSubmitting(btn, false);
      }
    });
  }

  // ==================== Password visibility toggle ====================
  document.querySelectorAll('[data-toggle="password"]').forEach(function (btn) {
    btn.addEventListener("click", function () {
      const inputId = btn.dataset.toggle;
      const input = document.getElementById(inputId);
      if (!input) return;
      const isPassword = input.type === "password";
      input.type = isPassword ? "text" : "password";
      btn.classList.toggle("showing", isPassword);
      btn.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
    });
  });

  // ==================== Password strength meter ====================
  (function initPasswordMeter() {
    const pwInput = document.getElementById("password");
    const meter = document.getElementById("pw-meter");
    const fill = document.getElementById("pw-meter-fill");
    const label = document.getElementById("pw-meter-label");
    if (!pwInput || !meter || !fill || !label) return;

    // Only show meter on register pages (forms with terms checkbox)
    const isRegister = document.getElementById("terms") !== null;
    if (!isRegister) return;

    function score(pw) {
      let s = 0;
      if (!pw) return 0;
      if (pw.length >= 8) s++;
      if (pw.length >= 12) s++;
      if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
      if (/[0-9]/.test(pw)) s++;
      if (/[^A-Za-z0-9]/.test(pw)) s++;
      return Math.min(s, 4);
    }

    const LABELS = ["Too weak", "Weak", "Okay", "Good", "Strong"];
    const COLORS = ["#D9534F", "#E9A23B", "#E9A23B", "#3B6EA5", "#10B981"];

    pwInput.addEventListener("input", function () {
      const pw = pwInput.value;
      if (!pw) {
        meter.classList.remove("visible");
        return;
      }
      meter.classList.add("visible");
      const s = score(pw);
      fill.style.width = ((s + 1) * 20) + "%";
      fill.style.background = COLORS[s];
      label.textContent = LABELS[s];
      label.style.color = COLORS[s];
    });
  })();

  // ==================== Terms checkbox validation ====================
  (function initTermsCheck() {
    const forms = document.querySelectorAll("#register-vendor-form, #register-rider-form");
    forms.forEach(function (form) {
      form.addEventListener("submit", function (e) {
        const terms = form.querySelector("#terms");
        if (terms && !terms.checked) {
          e.preventDefault();
          window.UI.toast("Please accept the Terms and Privacy Policy to continue.", "error");
          terms.focus();
          return false;
        }
      }, true); // capture phase — runs BEFORE the existing submit handler
    });
  })();
})();