/* public/rider/rider-shared.js
   Auth guard, shell injection, helpers. */

(function () {
  const NAV = [
    { page: "dashboard",     label: "Overview",        href: "/rider/dashboard",     icon: "grid" },
    { page: "deliveries",    label: "My deliveries",   href: "/rider/deliveries",    icon: "package" },
    { page: "history",       label: "History",         href: "/rider/history",       icon: "clock" },
    { page: "performance",   label: "Performance",     href: "/rider/performance",   icon: "chart" },
    { page: "verification",  label: "Verification",    href: "/rider/verification",  icon: "shield" },
    { page: "availability",  label: "Availability",    href: "/rider/availability",  icon: "zap" },
    { page: "notifications", label: "Notifications",   href: "/rider/notifications", icon: "bell" },
    { page: "profile",       label: "Profile",         href: "/rider/profile",       icon: "user" },
    { page: "account",       label: "Account",         href: "/rider/account",       icon: "settings" },
  ];

  const ICONS = {
    grid:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
    package:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 9.4 7.55 4.24"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    clock:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    chart:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>',
    shield:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    zap:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    bell:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    user:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  };

  function redirectToLogin() { window.location.href = "/pages/login"; }

  function injectShell(currentPage, user, riderProfile) {
    const sidebar = document.getElementById("rider-sidebar");
    const topbar = document.getElementById("rider-topbar");
    if (!sidebar || !topbar) return;


    const initials = (user.fullName || "R").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
    const avatarStyle = riderProfile && riderProfile.profilePhotoUrl
      ? ' style="background-image:url(' + riderProfile.profilePhotoUrl + ')"'
      : '';

    sidebar.innerHTML =
      '<a href="/rider/dashboard" class="rider-sidebar-brand">' +
        '<img src="/assets/images/logo.svg" alt="">' +
        '<span>Last Mile</span>' +
      '</a>' +
      '<nav class="rider-nav">' +
        NAV.map(function (item) {
          const active = item.page === currentPage ? " active" : "";
          return '<a href="' + item.href + '" class="rider-nav-item' + active + '">' +
            ICONS[item.icon] +
            '<span>' + item.label + '</span>' +
          '</a>';
        }).join("") +
      '</nav>' +
      '<div class="rider-sidebar-footer">' +
        '<div class="rider-sidebar-user">' +
          '<div class="rider-sidebar-avatar"' + avatarStyle + '>' + (avatarStyle ? '' : initials) + '</div>' +
          '<div class="rider-sidebar-name">' + (user.fullName || user.email) + '</div>' +
        '</div>' +
        '<button class="rider-logout" id="rider-logout-btn">Sign out</button>' +
      '</div>';

    const availClass = riderProfile ? (riderProfile.availability || "unavailable") : "unavailable";
    const availLabel = availClass.replace(/_/g, " ");

    topbar.innerHTML =
      '<div style="display:flex;align-items:center;gap:12px;">' +
        '<button class="rider-menu-toggle" id="rider-menu-toggle">☰</button>' +
        '<div class="rider-topbar-title">' +
          (NAV.find(n => n.page === currentPage) || { label: "Dashboard" }).label +
        '</div>' +
      '</div>' +
      '<div class="rider-topbar-actions">' +
        '<span class="rider-availability-pill ' + availClass + '">' + availLabel + '</span>' +
        '<a href="/rider/notifications" class="rider-notif-bell" title="Notifications">' +
          '🔔<span class="rider-notif-count hidden" id="rider-notif-count">0</span>' +
        '</a>' +
      '</div>';

    document.getElementById("rider-logout-btn").addEventListener("click", async function () {
      try { await window.API.post("/auth/logout"); } catch (_e) {}
      redirectToLogin();
    });

    document.getElementById("rider-menu-toggle").addEventListener("click", function () {
      document.getElementById("rider-sidebar").classList.toggle("open");
    });

    document.addEventListener("click", function (e) {
      const sb = document.getElementById("rider-sidebar");
      const tg = document.getElementById("rider-menu-toggle");
      if (window.innerWidth > 900) return;
      if (sb.classList.contains("open") && !sb.contains(e.target) && !tg.contains(e.target)) {
        sb.classList.remove("open");
      }
    });
  }

  async function refreshNotifCount() {
    try {
      const res = await window.API.get("/notifications/count");
      const el = document.getElementById("rider-notif-count");
      if (!el) return;
      const unread = res.data.unread || 0;
      if (unread > 0) { el.textContent = unread > 99 ? "99+" : String(unread); el.classList.remove("hidden"); }
      else { el.classList.add("hidden"); }
    } catch (_e) {}
  }

  window.RiderUtils = {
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
    qs(name) { return new URLSearchParams(window.location.search).get(name); },
    stars(r) {
      const n = Math.max(0, Math.min(5, Math.round(Number(r) || 0)));
      return "★".repeat(n) + "☆".repeat(5 - n);
    },
  };

  window.RIDER_READY = (async function () {
    try {
      const res = await window.API.get("/users/me");
      const data = res.data;
      if (!data || !data.user || data.user.role !== "rider") { redirectToLogin(); return null; }
      window.CURRENT_USER = data.user;
      window.RIDER_PROFILE = data.riderProfile;
      const page = document.body.dataset.page || "dashboard";
      injectShell(page, data.user, data.riderProfile);
      refreshNotifCount();
      setInterval(refreshNotifCount, 60000);
      return data;
    } catch (err) {
      redirectToLogin();
      return null;
    }
  })();
})();