/* public/vendor/vendor-shared.js
   Auth guard, layout injection, shared helpers. */

(function () {
  const NAV = [
    { page: "dashboard",     label: "Overview",       href: "/vendor/dashboard",       icon: "grid" },
    { page: "create",        label: "New delivery",   href: "/vendor/create-delivery", icon: "plus" },
    { page: "deliveries",    label: "My deliveries",  href: "/vendor/deliveries",      icon: "package" },
    { page: "payments",      label: "Payments",       href: "/vendor/payments",        icon: "wallet" },
    { page: "reviews",       label: "Reviews",        href: "/vendor/reviews",         icon: "star" },
    { page: "notifications", label: "Notifications",  href: "/vendor/notifications",   icon: "bell" },
    { page: "profile",       label: "Business profile", href: "/vendor/profile",       icon: "store" },
    { page: "account",       label: "Account",        href: "/vendor/account",         icon: "settings" },
  ];

  const ICONS = {
    grid:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
    plus:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    package:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 9.4 7.55 4.24"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    wallet:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>',
    star:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    bell:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    store:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-6h15L21 9"/><path d="M3 9v11h18V9"/><path d="M3 9h18"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  };

  function redirectToLogin() {
    window.location.href = "/pages/login";
  }

  function injectShell(currentPage, user) {
    const sidebar = document.getElementById("vendor-sidebar");
    const topbar = document.getElementById("vendor-topbar");
    if (!sidebar || !topbar) return;


    const initials = (user.fullName || "V").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();

    sidebar.innerHTML =
      '<a href="/vendor/dashboard" class="vendor-sidebar-brand">' +
        '<img src="/assets/images/logo.svg" alt="">' +
        '<span>Last Mile</span>' +
      '</a>' +
      '<nav class="vendor-nav">' +
        NAV.map(function (item) {
          const active = item.page === currentPage ? " active" : "";
          return '<a href="' + item.href + '" class="vendor-nav-item' + active + '">' +
            ICONS[item.icon] +
            '<span>' + item.label + '</span>' +
          '</a>';
        }).join("") +
      '</nav>' +
      '<div class="vendor-sidebar-footer">' +
        '<div class="vendor-sidebar-user">' +
          '<div class="vendor-sidebar-avatar">' + initials + '</div>' +
          '<div class="vendor-sidebar-name">' + (user.fullName || user.email) + '</div>' +
        '</div>' +
        '<button class="vendor-logout" id="vendor-logout-btn">Sign out</button>' +
      '</div>';

    topbar.innerHTML =
      '<div style="display:flex;align-items:center;gap:12px;">' +
        '<button class="vendor-menu-toggle" id="vendor-menu-toggle">☰</button>' +
        '<div class="vendor-topbar-title" id="vendor-topbar-title">' +
          (NAV.find(n => n.page === currentPage) || { label: "Dashboard" }).label +
        '</div>' +
      '</div>' +
      '<div class="vendor-topbar-actions">' +
        '<a href="/vendor/notifications" class="vendor-notif-bell" title="Notifications">' +
          '🔔<span class="vendor-notif-count hidden" id="vendor-notif-count">0</span>' +
        '</a>' +
      '</div>';

    document.getElementById("vendor-logout-btn").addEventListener("click", async function () {
      try { await window.API.post("/auth/logout"); } catch (_e) {}
      redirectToLogin();
    });

    document.getElementById("vendor-menu-toggle").addEventListener("click", function () {
      document.getElementById("vendor-sidebar").classList.toggle("open");
    });

    // Close sidebar when clicking outside on mobile
    document.addEventListener("click", function (e) {
      const sb = document.getElementById("vendor-sidebar");
      const tg = document.getElementById("vendor-menu-toggle");
      if (window.innerWidth > 900) return;
      if (sb.classList.contains("open") && !sb.contains(e.target) && !tg.contains(e.target)) {
        sb.classList.remove("open");
      }
    });
  }

  async function refreshNotifCount() {
    try {
      const res = await window.API.get("/notifications/count");
      const el = document.getElementById("vendor-notif-count");
      if (!el) return;
      const unread = res.data.unread || 0;
      if (unread > 0) { el.textContent = unread > 99 ? "99+" : String(unread); el.classList.remove("hidden"); }
      else { el.classList.add("hidden"); }
    } catch (_e) {}
  }

  // ---- Helpers exposed globally ----
  window.VendorUtils = {
    badge(status) {
      const safe = String(status || "").replace(/[^a-z_]/g, "");
      return '<span class="badge badge-' + safe + '">' + (status || "").replace(/_/g, " ") + '</span>';
    },
    money(n) {
      const v = Number(n) || 0;
      return "₦" + v.toLocaleString("en-NG", { maximumFractionDigits: 0 });
    },
    date(d) {
      if (!d) return "—";
      const dt = new Date(d);
      return dt.toLocaleDateString("en-NG", { year: "numeric", month: "short", day: "numeric" });
    },
    dateTime(d) {
      if (!d) return "—";
      const dt = new Date(d);
      return dt.toLocaleDateString("en-NG", { month: "short", day: "numeric" }) + " · " +
             dt.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
    },
    timeAgo(d) {
      if (!d) return "";
      const dt = new Date(d);
      const diff = (Date.now() - dt.getTime()) / 1000;
      if (diff < 60) return "just now";
      if (diff < 3600) return Math.floor(diff / 60) + "m ago";
      if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
      if (diff < 604800) return Math.floor(diff / 86400) + "d ago";
      return dt.toLocaleDateString("en-NG", { month: "short", day: "numeric" });
    },
    escape(s) {
      if (s == null) return "";
      return String(s).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    },
    qs(name) {
      return new URLSearchParams(window.location.search).get(name);
    },
  };

  // ---- Boot ----
  window.VENDOR_READY = (async function () {
    try {
      const res = await window.API.get("/users/me");
      const data = res.data;
      if (!data || !data.user || data.user.role !== "vendor") {
        redirectToLogin();
        return null;
      }
      window.CURRENT_USER = data.user;
      window.VENDOR_PROFILE = data.vendorProfile;
      const page = document.body.dataset.page || "dashboard";
      injectShell(page, data.user);
      refreshNotifCount();
      setInterval(refreshNotifCount, 60000);
      return data;
    } catch (err) {
      redirectToLogin();
      return null;
    }
  })();
})();