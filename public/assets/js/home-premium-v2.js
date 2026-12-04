/* public/assets/js/home-premium-v2.js
   Homepage polish v2 — scroll parallax, scroll indicator, stat observer. */

(function () {
  // ============================================================
  // 1. Hero scroll parallax
  // ============================================================
  const heroSection = document.querySelector(".hero-3");
  if (heroSection) {
    let raf = null;

    function updateParallax() {
      const scrollY = window.scrollY || window.pageYOffset;
      const limit = window.innerHeight * 1.5;
      const clamped = Math.min(scrollY, limit);
      heroSection.style.setProperty("--hero-scroll", String(clamped));
      raf = null;
    }

    window.addEventListener("scroll", function () {
      if (!raf) raf = requestAnimationFrame(updateParallax);
    }, { passive: true });

    updateParallax();
  }

  // ============================================================
  // 2. Inject scroll-down indicator into hero
  // ============================================================
  if (heroSection && !document.querySelector(".hero-scroll-indicator")) {
    const indicator = document.createElement("div");
    indicator.className = "hero-scroll-indicator";
    indicator.textContent = "Scroll";
    indicator.setAttribute("aria-hidden", "true");
    heroSection.appendChild(indicator);
  }

  // ============================================================
  // 3. Stat strip observer — adds .in-view to each item so the
  //    underline draws in and the number pulses on entry
  // ============================================================
  const statItems = document.querySelectorAll(".stat-strip-item");
  if (statItems.length) {
    if ("IntersectionObserver" in window) {
      const statObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              statObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.35, rootMargin: "0px 0px -40px 0px" }
      );
      statItems.forEach(function (el) { statObserver.observe(el); });
    } else {
      statItems.forEach(function (el) { el.classList.add("in-view"); });
    }
  }
})();