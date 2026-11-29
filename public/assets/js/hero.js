/* public/assets/js/hero.js
   Interactive hero (mouse-tracked tilt + parallax),
   scroll-triggered reveals, and animated counters. */

(function () {
  // ----- Interactive hero -----
  const heroSection = document.querySelector(".hero-2");
  const heroMedia = document.querySelector(".hero-2-media");

  if (heroSection && heroMedia) {
    let raf = null;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    function apply() {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      heroSection.style.setProperty("--mx", currentX.toFixed(3));
      heroSection.style.setProperty("--my", currentY.toFixed(3));

      if (Math.abs(targetX - currentX) > 0.0015 || Math.abs(targetY - currentY) > 0.0015) {
        raf = requestAnimationFrame(apply);
      } else {
        raf = null;
      }
    }

    function schedule() {
      if (!raf) raf = requestAnimationFrame(apply);
    }

    heroSection.addEventListener("mousemove", function (e) {
      const rect = heroSection.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      targetX = Math.max(-0.5, Math.min(0.5, x));
      targetY = Math.max(-0.5, Math.min(0.5, y));
      schedule();
    });

    heroSection.addEventListener("mouseleave", function () {
      targetX = 0;
      targetY = 0;
      schedule();
    });

    // Touch: reset on scroll-away.
    window.addEventListener("touchstart", function () {
      targetX = 0;
      targetY = 0;
      schedule();
    }, { passive: true });
  }

  // ----- Scroll reveal -----
  const reveals = document.querySelectorAll(".reveal");
  if (reveals.length) {
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
      );
      reveals.forEach(function (el) { observer.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add("in-view"); });
    }
  }

  // ----- Animated counters -----
  const counters = document.querySelectorAll("[data-counter]");
  if (counters.length) {
    function runCounter(el) {
      const target = parseFloat(el.dataset.counter) || 0;
      const duration = parseInt(el.dataset.counterDuration, 10) || 1600;
      const start = performance.now();

      function tick(now) {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 4); // easeOutQuart
        const value = target * eased;
        el.textContent = Math.round(value).toLocaleString("en-NG");
        if (progress < 1) requestAnimationFrame(tick);
        else el.textContent = Math.round(target).toLocaleString("en-NG");
      }
      requestAnimationFrame(tick);
    }

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              observer.unobserve(entry.target);
              runCounter(entry.target);
            }
          });
        },
        { threshold: 0.4 }
      );
      counters.forEach(function (el) { observer.observe(el); });
    } else {
      counters.forEach(runCounter);
    }
  }
})();