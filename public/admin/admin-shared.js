/* public/admin/admin-shared.js
   Auth guard, shell, helpers for the admin dashboard. */

(function () {
  const NAV = [
    { section: "Overview" },
    { page: "dashboard", label: "Dashboard", href: "/admin/dashboard", icon: "grid" },
    { section: "Management" },
    { page: "users",     label: "User management",  href: "/admin/users",     icon: "users" },
    { page: "riders",    label: "Riders",            href: "/admin/riders",    icon: "bike" },
    { page: "deliveries", label: "Deliveries",       href: "/admin/deliveries", icon: "package" },
    { page: "assignments", label: "Assignment center", href: "/admin/assignments", icon: "zap" },
    { section: "Operations" },
    { page: "disputes",  label: "Disputes",          href: "/admin/disputes",  icon: "alert" },
    { page: "reviews",   label: "Reviews",           href: "/admin/reviews",   icon: "star" },
    { section: "Insights" },
    { page: "analytics", label: "Analytics",         href: "/admin/analytics", icon: "chart" },
    { page: "audit-logs", label: "Audit logs",        href: "/admin/audit-logs", icon: "list" },
    { section: "System" },
    { page: "notifications", label: "Notifications", href: "/admin/notifications", icon: "bell" },
    { page: "settings",  label: "Platform settings", href: "/admin/settings",  icon: "settings" },
  ];

  const ICONS = {
    grid:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
    users:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    bike:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6h3l1.5 3"/><path d="M5 17.5 9 6h6l3.5 11.5"/></svg>',
    package: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 9.4 7.55 4.24"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    zap:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    alert:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    star:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    chart:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>',
    list:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
    bell:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    settings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  };

  function redirectToLogin() { window.location.href = "/pages/login"; }

  function injectShell(currentPage, user) {
    const sidebar = document.getElementById("admin-sidebar");
    const topbar = document.getElementById("admin-topbar");
    if (!sidebar || !topbar) return;


    const initials = (user.fullName || "A").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();

    sidebar.innerHTML =
      '<a href="/admin/dashboard" class="admin-sidebar-brand">' +
        '<img src="/assets/images/logo.svg" alt="">' +
        '<span>Last Mile · Admin</span>' +
      '</a>' +
      NAV.map(function (item) {
        if (item.section) {
          return '<div class="admin-nav-section">' + item.section + '</div>';
        }
        const active = item.page === currentPage ? " active" : "";
        return '<a href="' + item.href + '" class="admin-nav-item' + active + '">' +
          ICONS[item.icon] +
          '<span>' + item.label + '</span>' +
        '</a>';
      }).join("") +
      '<div class="admin-sidebar-footer">' +
        '<div class="admin-sidebar-user">' +
          '<div class="admin-sidebar-avatar">' + initials + '</div>' +
          '<div class="admin-sidebar-name">' + (user.fullName || user.email) + '</div>' +
        '</div>' +
        '<button class="admin-logout" id="admin-logout-btn">Sign out</button>' +
      '</div>';

    const title = NAV.find(n => n.page === currentPage);
    topbar.innerHTML =
      '<div style="display:flex;align-items:center;gap:12px;">' +
        '<button class="admin-menu-toggle" id="admin-menu-toggle">☰</button>' +
        '<div class="admin-topbar-title">' + (title ? title.label : "Dashboard") + '</div>' +
      '</div>' +
      '<div class="admin-topbar-actions">' +
        '<a href="/admin/notifications" class="admin-notif-bell" title="Notifications">' +
          '🔔<span class="admin-notif-count hidden" id="admin-notif-count">0</span>' +
        '</a>' +
      '</div>';

    document.getElementById("admin-logout-btn").addEventListener("click", async function () {
      try { await window.API.post("/auth/logout"); } catch (_e) {}
      redirectToLogin();
    });

    document.getElementById("admin-menu-toggle").addEventListener("click", function () {
      document.getElementById("admin-sidebar").classList.toggle("open");
    });

    document.addEventListener("click", function (e) {
      const sb = document.getElementById("admin-sidebar");
      const tg = document.getElementById("admin-menu-toggle");
      if (window.innerWidth > 900) return;
      if (sb.classList.contains("open") && !sb.contains(e.target) && !tg.contains(e.target)) {
        sb.classList.remove("open");
      }
    });
  }

  async function refreshNotifCount() {
    try {
      const res = await window.API.get("/notifications/count");
      const el = document.getElementById("admin-notif-count");
      if (!el) return;
      const unread = res.data.unread || 0;
      if (unread > 0) { el.textContent = unread > 99 ? "99+" : String(unread); el.classList.remove("hidden"); }
      else { el.classList.add("hidden"); }
    } catch (_e) {}
  }

  window.AdminUtils = {
    badge(status) {
      const safe = String(status || "").replace(/[^a-z_]/g, "");
      return '<span class="badge badge-' + safe + '">' + (status || "").replace(/_/g, " ") + '</span>';
    },
    money(n) { return "₦" + (Number(n) || 0).toLocaleString("en-NG", { maximumFractionDigits: 0 }); },
    date(d) { if (!d) return "—"; return new Date(d).toLocaleDateString("en-NG", { year: "numeric", month: "short", day: "numeric" }); },
    dateTime(d) {
      if (!d) return "—";
      const dt = new Date(d);
      return dt.toLocaleDateString("en-NG", { month: "short", day: "numeric" }) + " · " +
             dt.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
    },
    timeAgo(d) {
      if (!d) return "";
      const diff = (Date.now() - new Date(d).getTime()) / 1000;
      if (diff < 60) return "just now";
      if (diff < 3600) return Math.floor(diff / 60) + "m ago";
      if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
      if (diff < 604800) return Math.floor(diff / 86400) + "d ago";
      return new Date(d).toLocaleDateString("en-NG", { month: "short", day: "numeric" });
    },
    escape(s) { if (s == null) return ""; return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); },
    qs(name) { return new URLSearchParams(window.location.search).get(name); },
    stars(r) { const n = Math.max(0, Math.min(5, Math.round(Number(r) || 0))); return "★".repeat(n) + "☆".repeat(5 - n); },
  };

  window.ADMIN_READY = (async function () {
    try {
      const res = await window.API.get("/users/me");
      const data = res.data;
      if (!data || !data.user || data.user.role !== "admin") { redirectToLogin(); return null; }
      window.CURRENT_USER = data.user;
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