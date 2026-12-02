/* public/assets/js/public.js
   Public page interactions: flash messages, FAQ accordion, stub contact form. */
(function () {
  // Flash from ?login=success (fallback landing page for unknown roles)
  const params = new URLSearchParams(location.search);
  if (params.get("login") === "success") {
    const name = params.get("name") || "friend";
    window.UI.toast("Welcome back, " + name + "!", "success");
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