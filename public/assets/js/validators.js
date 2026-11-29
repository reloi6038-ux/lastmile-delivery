/* public/assets/js/validators.js
   Client-side validators mirroring server rules. */
(function () {
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

  function isEmail(v) { return typeof v === "string" && EMAIL_RE.test(v.trim()); }
  function isPhone(v) { return !v || PHONE_RE.test(v.trim()); }
  function isStrongPassword(v) { return typeof v === "string" && v.length >= 8; }
  function isNonEmpty(v) { return typeof v === "string" && v.trim().length > 0; }
  function minLength(v, n) { return typeof v === "string" && v.trim().length >= n; }

  window.Validators = { isEmail, isPhone, isStrongPassword, isNonEmpty, minLength };
})();