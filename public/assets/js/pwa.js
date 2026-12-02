/* public/assets/js/pwa.js
   - Registers service worker
   - Injects manifest + Apple meta tags
   - Shows install button (Chrome/Edge/Android via beforeinstallprompt)
   - Shows iOS hint banner (Safari has no native prompt) */

(function () {
  // ---- Service worker registration ----
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/service-worker.js", { scope: "/" }).then(function (reg) {
        // Check for updates silently
        if (reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
      }).catch(function (err) {
        console.warn("[PWA] Service worker registration failed:", err);
      });
    });
  }

  // ---- Inject head tags (fallback for pages without them hardcoded) ----
  (function injectHead() {
    const head = document.head;
    if (!head) return;

    function ensure(selector, create) {
      if (!head.querySelector(selector)) head.appendChild(create());
    }

    ensure('link[rel="manifest"]', () => {
      const el = document.createElement("link");
      el.rel = "manifest";
      el.href = "/manifest.json";
      return el;
    });

    ensure('meta[name="theme-color"]', () => {
      const el = document.createElement("meta");
      el.name = "theme-color";
      el.content = "#147D5A";
      return el;
    });

    ensure('link[rel="apple-touch-icon"]', () => {
      const el = document.createElement("link");
      el.rel = "apple-touch-icon";
      el.href = "/assets/icons/icon-180.png";
      return el;
    });

    ensure('meta[name="apple-mobile-web-app-capable"]', () => {
      const el = document.createElement("meta");
      el.name = "apple-mobile-web-app-capable";
      el.content = "yes";
      return el;
    });

    ensure('meta[name="apple-mobile-web-app-status-bar-style"]', () => {
      const el = document.createElement("meta");
      el.name = "apple-mobile-web-app-status-bar-style";
      el.content = "black-translucent";
      return el;
    });

    ensure('meta[name="apple-mobile-web-app-title"]', () => {
      const el = document.createElement("meta");
      el.name = "apple-mobile-web-app-title";
      el.content = "Last Mile";
      return el;
    });
  })();

  // ---- Detect standalone mode ----
  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches
        || window.navigator.standalone === true;
  }

  // ---- Install prompt (Chrome/Edge/Android) ----
  let deferredPrompt = null;

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    showInstallButton();
  });

  window.addEventListener("appinstalled", function () {
    removeInstallUI();
    try { localStorage.setItem("pwa_installed", "1"); } catch (e) {}
  });

  function showInstallButton() {
    if (isStandalone()) return;
    if (localStorage.getItem("pwa_install_dismissed") === "1") return;
    if (document.getElementById("pwa-install-wrapper")) return;

    const wrapper = document.createElement("div");
    wrapper.id = "pwa-install-wrapper";
    wrapper.style.cssText = [
      "position:fixed", "bottom:20px", "right:16px", "z-index:250",
      "display:flex", "gap:6px", "align-items:center",
      "animation:pwaSlideIn 400ms cubic-bezier(0.2,0.8,0.2,1)",
    ].join(";");

    wrapper.innerHTML =
      '<button id="pwa-install-btn" style="' +
        "padding:12px 18px;background:#147D5A;color:#fff;border:none;" +
        "border-radius:999px;font-weight:700;font-size:13px;" +
        "box-shadow:0 8px 24px rgba(20,125,90,0.4);cursor:pointer;" +
        "display:flex;align-items:center;gap:6px;font-family:system-ui,sans-serif;" +
      '">📲 Install app</button>' +
      '<button id="pwa-dismiss-btn" aria-label="Dismiss" style="' +
        "width:34px;height:34px;background:#fff;border:1px solid #E5E7EB;" +
        "border-radius:50%;cursor:pointer;font-size:16px;color:#718096;" +
        "font-weight:400;line-height:1;display:flex;align-items:center;justify-content:center;" +
      '">×</button>';

    document.body.appendChild(wrapper);

    // Animation (injected once)
    if (!document.getElementById("pwa-anim-style")) {
      const style = document.createElement("style");
      style.id = "pwa-anim-style";
      style.textContent = "@keyframes pwaSlideIn{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}";
      document.head.appendChild(style);
    }

    document.getElementById("pwa-install-btn").addEventListener("click", async function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try {
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") removeInstallUI();
      } catch (e) {}
      deferredPrompt = null;
    });

    document.getElementById("pwa-dismiss-btn").addEventListener("click", function () {
      removeInstallUI();
      try { localStorage.setItem("pwa_install_dismissed", "1"); } catch (e) {}
    });
  }

  function removeInstallUI() {
    const el = document.getElementById("pwa-install-wrapper");
    if (el) el.remove();
    const hint = document.getElementById("pwa-ios-hint");
    if (hint) hint.remove();
  }

  // ---- iOS hint banner ----
  function maybeShowIosHint() {
    if (isStandalone()) return;
    const ua = navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
    if (!isIos || !isSafari) return;
    if (localStorage.getItem("pwa_ios_hint_dismissed") === "1") return;
    if (document.getElementById("pwa-ios-hint")) return;

    const hint = document.createElement("div");
    hint.id = "pwa-ios-hint";
    hint.style.cssText = "position:fixed;bottom:0;left:0;right:0;z-index:250;padding:16px 20px;background:#fff;border-top:1px solid #E5E7EB;box-shadow:0 -4px 20px rgba(0,0,0,0.1);font-family:system-ui,sans-serif;animation:pwaSlideIn 400ms cubic-bezier(0.2,0.8,0.2,1);";

    hint.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">' +
        '<div style="flex:1;">' +
          '<div style="font-weight:700;font-size:14px;color:#101D2C;margin-bottom:4px;">Install Last Mile</div>' +
          '<div style="font-size:12px;color:#718096;line-height:1.5;">Tap <strong>Share</strong> then <strong>Add to Home Screen</strong> to install this app.</div>' +
        '</div>' +
        '<button id="pwa-ios-dismiss" aria-label="Dismiss" style="background:none;border:none;font-size:22px;color:#718096;cursor:pointer;padding:0 4px;line-height:1;">×</button>' +
      '</div>';

    document.body.appendChild(hint);

    if (!document.getElementById("pwa-anim-style")) {
      const style = document.createElement("style");
      style.id = "pwa-anim-style";
      style.textContent = "@keyframes pwaSlideIn{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}";
      document.head.appendChild(style);
    }

    document.getElementById("pwa-ios-dismiss").addEventListener("click", function () {
      hint.remove();
      try { localStorage.setItem("pwa_ios_hint_dismissed", "1"); } catch (e) {}
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", maybeShowIosHint);
  } else {
    maybeShowIosHint();
  }
})();