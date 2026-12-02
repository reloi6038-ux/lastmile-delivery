/* public/assets/js/format.js
   Shared formatting helpers. Provides window.AppFormat.
   Dashboards still have their own utils (VendorUtils, RiderUtils, AdminUtils);
   this provides a canonical implementation for future code. */

(function () {
  function money(n) {
    const v = Number(n) || 0;
    return "\u20A6" + v.toLocaleString("en-NG", { maximumFractionDigits: 0 });
  }

  function date(d) {
    if (!d) return "\u2014";
    return new Date(d).toLocaleDateString("en-NG", {
      year: "numeric", month: "short", day: "numeric",
    });
  }

  function dateTime(d) {
    if (!d) return "\u2014";
    const dt = new Date(d);
    return dt.toLocaleDateString("en-NG", { month: "short", day: "numeric" })
      + " \u00B7 "
      + dt.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
  }

  function timeAgo(d) {
    if (!d) return "";
    const diff = (Date.now() - new Date(d).getTime()) / 1000;
    if (diff < 60) return "just now";
    if (diff < 3600) return Math.floor(diff / 60) + "m ago";
    if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
    if (diff < 604800) return Math.floor(diff / 86400) + "d ago";
    return date(d);
  }

  function stars(rating) {
    const n = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    return "\u2605".repeat(n) + "\u2606".repeat(5 - n);
  }

  function statusBadge(status) {
    const safe = String(status || "").replace(/[^a-z_]/g, "");
    return '<span class="badge badge-' + safe + '">' + (status || "").replace(/_/g, " ") + '</span>';
  }

  function escape(s) {
    if (s == null) return "";
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  window.AppFormat = { money, date, dateTime, timeAgo, stars, statusBadge, escape };
})();