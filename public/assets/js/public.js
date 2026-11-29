/* public/assets/js/public.js
   Public page interactions: flash messages, FAQ accordion, stub contact form. */
(function () {
  // Flash from ?login=success
  const params = new URLSearchParams(location.search);
  if (params.get("login") === "success") {
    const name = params.get("name") || "friend";
    const role = params.get("role") || "";
    if (role === "rider") {
      window.UI.toast("Welcome, " + name + "! Rider dashboard arrives in Phase 22.", "info");
    } else if (role === "admin") {
      window.UI.toast("Welcome, " + name + "! Admin dashboard arrives in Phase 23.", "info");
    } else {
      window.UI.toast("Welcome back, " + name + "!", "success");
    }
    history.replaceState({}, "", location.pathname);
  }

  // FAQ accordion
  document.querySelectorAll(".faq-q").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const item = btn.closest(".faq-item");
      const wasOpen = item.classList.contains("open");
      document.querySelectorAll(".faq-item").forEach(function (i) { i.classList.remove("open"); });
      if (!wasOpen) item.classList.add("open");
    });
  });

  // Contact form (stub — real handler is out of scope)
  const contactForm = document.getElementById("contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      window.UI.toast("Thank you! We'll be in touch shortly.", "success");
      contactForm.reset();
    });
  }
})();