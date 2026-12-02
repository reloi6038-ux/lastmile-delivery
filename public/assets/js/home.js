/* public/assets/js/home.js
   Homepage interactions: cursor glow, scroll progress, magnetic buttons,
   3D tilt cards, testimonial carousel, marquee, tracking widget. */

(function () {
  // ---- Scroll progress bar ----
  const progress = document.createElement("div");
  progress.className = "scroll-progress";
  document.body.appendChild(progress);

  function updateProgress() {
    const top = window.scrollY;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (h > 0 ? (top / h) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  // ---- Cursor glow (desktop only) ----
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    document.body.appendChild(glow);

    let x = window.innerWidth / 2, y = window.innerHeight / 2;
    let tx = x, ty = y;

    document.addEventListener("mousemove", function (e) {
      tx = e.clientX; ty = e.clientY;
    }, { passive: true });

    function loop() {
      x += (tx - x) * 0.07;
      y += (ty - y) * 0.07;
      glow.style.transform = "translate(" + x + "px, " + y + "px) translate(-50%, -50%)";
      requestAnimationFrame(loop);
    }
    loop();
  }

  // ---- Magnetic buttons ----
  document.querySelectorAll("[data-magnetic]").forEach(function (el) {
    el.addEventListener("mousemove", function (e) {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - r.left - r.width / 2;
      const dy = e.clientY - r.top - r.height / 2;
      el.style.transform = "translate(" + dx * 0.18 + "px, " + dy * 0.18 + "px)";
      el.style.transition = "transform 60ms";
    });
    el.addEventListener("mouseleave", function () {
      el.style.transition = "transform 400ms cubic-bezier(0.2, 0.8, 0.2, 1)";
      el.style.transform = "";
    });
  });

  // ---- 3D tilt feature cards ----
  document.querySelectorAll("[data-tilt]").forEach(function (el) {
    el.addEventListener("mousemove", function (e) {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform =
        "perspective(1000px) rotateY(" + (x * 6) + "deg) rotateX(" + (y * -6) + "deg) translateY(-4px)";
    });
    el.addEventListener("mouseleave", function () {
      el.style.transform = "";
    });
  });

  // ---- Marquee (duplicate content for seamless loop) ----
  const marquee = document.querySelector(".marquee");
  if (marquee && !marquee.dataset.duplicated) {
    marquee.innerHTML += marquee.innerHTML;
    marquee.dataset.duplicated = "true";
  }

  // ---- Testimonial carousel ----
  const track = document.querySelector(".testimonial-track");
  if (track) {
    const slides = track.querySelectorAll(".testimonial-slide");
    const dots = document.querySelectorAll(".carousel-dot");
    const prevBtn = document.querySelector(".carousel-arrow.prev");
    const nextBtn = document.querySelector(".carousel-arrow.next");
    const total = slides.length;
    let idx = 0;
    let timer = null;

    function go(i) {
      idx = (i + total) % total;
      track.style.transform = "translateX(-" + (idx * 100) + "%)";
      dots.forEach(function (d, j) { d.classList.toggle("active", j === idx); });
    }

    function autoplay() {
      clearInterval(timer);
      timer = setInterval(function () { go(idx + 1); }, 6500);
    }

    if (prevBtn) prevBtn.addEventListener("click", function () { go(idx - 1); autoplay(); });
    if (nextBtn) nextBtn.addEventListener("click", function () { go(idx + 1); autoplay(); });
    dots.forEach(function (d, j) {
      d.addEventListener("click", function () { go(j); autoplay(); });
    });

    go(0);
    autoplay();
  }

  // ---- Tracking widget (inline lookup) ----
  const trackForm = document.getElementById("tracking-form");
  const trackInput = document.getElementById("tracking-input");
  const trackResult = document.getElementById("tracking-result");

  if (trackForm && trackInput && trackResult) {
    const STATUS_LABELS = {
      pending: "Pending",
      assigned: "Assigned",
      accepted: "Accepted",
      picked_up: "Picked up",
      in_transit: "In transit",
      delivered: "Delivered",
      failed: "Failed",
      cancelled: "Cancelled",
    };

    trackForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const ref = (trackInput.value || "").trim().toUpperCase();
      if (!ref) { trackInput.focus(); return; }

      trackResult.innerHTML =
        '<div class="tracking-result-card" style="text-align:center;color:var(--slate);font-size:13px;">Looking up ' + ref + '…</div>';

      try {
        const res = await fetch("/api/v1/tracking/" + encodeURIComponent(ref));
        const data = await res.json();

        if (!res.ok) {
          trackResult.innerHTML =
            '<div class="tracking-result-error">' + (data.message || "Delivery not found") + "</div>";
          return;
        }

        const d = data.data;
        trackResult.innerHTML =
          '<div class="tracking-result-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
              '<span style="font-family:var(--font-mono);font-size:12px;font-weight:700;color:var(--forest);">' + d.trackingReference + '</span>' +
              '<span style="font-size:11px;font-weight:700;color:var(--navy);text-transform:uppercase;letter-spacing:0.05em;">' + (STATUS_LABELS[d.status] || d.status) + '</span>' +
            '</div>' +
            '<div style="font-size:13px;color:var(--charcoal);margin-bottom:6px;"><strong>' + (d.pickupArea || "—") + "</strong> → <strong>" + (d.destinationArea || "—") + "</strong></div>" +
            '<div style="font-size:11px;color:var(--slate);margin-bottom:10px;">Last update: ' + new Date(d.lastUpdateAt).toLocaleString("en-NG") + "</div>" +
            '<a href="/track?ref=' + encodeURIComponent(d.trackingReference) + '" style="display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:var(--forest);text-decoration:none;">View full timeline →</a>' +
          "</div>";
      } catch (err) {
        trackResult.innerHTML = '<div class="tracking-result-error">Connection error. Please try again.</div>';
      }
    });
  }
})();