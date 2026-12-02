/* public/assets/js/track.js
   Public tracking page logic. */

(function () {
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

  // Timeline stage order (used to mark past stages "completed")
  const STAGE_ORDER = ["pending", "assigned", "accepted", "picked_up", "in_transit", "delivered"];

  const RECENT_KEY = "lmd_recent_refs";
  const MAX_RECENT = 5;

  const form = document.getElementById("track-form");
  const input = document.getElementById("track-input");
  const button = document.getElementById("track-button");
  const output = document.getElementById("track-output");
  const recentEl = document.getElementById("track-recent");

  function esc(s) {
    if (s == null) return "";
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function fmtDateTime(d) {
    if (!d) return "—";
    return new Date(d).toLocaleString("en-NG", {
      year: "numeric", month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  }

  function fmtDate(d) {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-NG", {
      year: "numeric", month: "short", day: "numeric",
    });
  }

  // ---- Recent searches ----
  function loadRecent() {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; }
    catch (e) { return []; }
  }
  function saveRecent(ref) {
    const refs = loadRecent().filter(r => r !== ref);
    refs.unshift(ref);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(refs.slice(0, MAX_RECENT))); } catch (e) {}
  }
  function renderRecent() {
    const refs = loadRecent();
    if (!refs.length) { recentEl.innerHTML = ""; return; }
    recentEl.innerHTML = "<span>Recent:</span>" + refs.map(r =>
      '<button class="track-recent-chip" data-ref="' + esc(r) + '">' + esc(r) + "</button>"
    ).join("");
    recentEl.querySelectorAll(".track-recent-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        input.value = chip.dataset.ref;
        lookup(chip.dataset.ref);
      });
    });
  }

  // ---- UI states ----
  function renderLoading(ref) {
    output.innerHTML =
      '<div class="track-loading">' +
        '<div class="track-spinner"></div>' +
        '<div class="track-loading-title">Looking up ' + esc(ref) + '…</div>' +
      "</div>";
  }

  function renderError(message) {
    output.innerHTML =
      '<div class="track-error">' +
        '<div class="track-error-icon">✕</div>' +
        '<div class="track-error-title">' + esc(message.title) + "</div>" +
        '<div class="track-error-text">' + esc(message.text) + "</div>" +
      "</div>";
  }

  function renderEmpty() {
    output.innerHTML =
      '<div class="track-empty">' +
        '<div class="track-empty-icon">📦</div>' +
        '<div class="track-empty-title">Ready when you are</div>' +
        '<div class="track-empty-text">Paste your tracking reference above to see status, route, and timeline.</div>' +
      "</div>";
  }

  function renderResult(data) {
    const statusLabel = STATUS_LABELS[data.status] || data.status;
    const isTerminal = ["delivered", "failed", "cancelled"].includes(data.status);

    // Determine which timeline entries are "completed" vs "current"
    const currentStageIndex = STAGE_ORDER.indexOf(data.status);

    const timelineHtml = (data.timeline || []).map((event, idx) => {
      const eventStage = STAGE_ORDER.indexOf(event.status);
      let stateClass = "pending";
      if (isTerminal) {
        stateClass = "completed";
      } else if (eventStage >= 0 && eventStage < currentStageIndex) {
        stateClass = "completed";
      } else if (eventStage === currentStageIndex && idx === data.timeline.length - 1) {
        stateClass = "current";
      }
      return (
        '<div class="track-timeline-item ' + stateClass + '">' +
          '<div class="track-timeline-dot"></div>' +
          '<div class="track-timeline-status">' + esc(event.status.replace(/_/g, " ")) + "</div>" +
          (event.note ? '<div class="track-timeline-note">' + esc(event.note) + "</div>" : "") +
          '<div class="track-timeline-time">' + fmtDateTime(event.createdAt) + "</div>" +
        "</div>"
      );
    }).join("");

    output.innerHTML =
      '<div class="track-result">' +
        '<div class="track-result-header">' +
          '<div class="track-result-top">' +
            '<div>' +
              '<div class="track-result-ref">' + esc(data.trackingReference) + "</div>" +
              '<div class="track-result-status-label">Current status</div>' +
              '<div class="track-result-status-value">' + esc(statusLabel) + "</div>" +
            "</div>" +
            '<div class="track-result-status-badge ' + esc(data.status) + '">' + esc(statusLabel) + "</div>" +
          "</div>" +
        "</div>" +

        '<div class="track-route">' +
          '<div class="track-route-point">' +
            '<div class="track-route-label">From</div>' +
            '<div class="track-route-area">' + esc(data.pickupArea || "Not provided") + "</div>" +
          "</div>" +
          '<div class="track-route-arrow">→</div>' +
          '<div class="track-route-point">' +
            '<div class="track-route-label">To</div>' +
            '<div class="track-route-area">' + esc(data.destinationArea || "Not provided") + "</div>" +
          "</div>" +
        "</div>" +

        '<div class="track-meta">' +
          '<div class="track-meta-cell">' +
            '<div class="track-meta-label">Package</div>' +
            '<div class="track-meta-value">' + esc(data.packageCategory || "—") + "</div>" +
          "</div>" +
          '<div class="track-meta-cell">' +
            '<div class="track-meta-label">Created</div>' +
            '<div class="track-meta-value">' + fmtDate(data.createdAt) + "</div>" +
          "</div>" +
          '<div class="track-meta-cell">' +
            '<div class="track-meta-label">Last update</div>' +
            '<div class="track-meta-value">' + fmtDateTime(data.lastUpdateAt) + "</div>" +
          "</div>" +
        "</div>" +

        '<div class="track-timeline">' +
          '<div class="track-timeline-title">Timeline</div>' +
          '<div class="track-timeline-list">' + timelineHtml + "</div>" +
        "</div>" +

        '<div class="track-result-footer">' +
          'Need help? Contact your vendor directly — they can escalate any issue to our team.' +
        "</div>" +
      "</div>";
  }

  // ---- Lookup ----
  async function lookup(ref) {
    ref = String(ref || "").trim().toUpperCase();
    if (!ref) { input.focus(); return; }

    button.disabled = true;
    renderLoading(ref);

    try {
      const res = await fetch("/api/v1/tracking/" + encodeURIComponent(ref), {
        headers: { "Accept": "application/json" },
      });
      const body = await res.json();

      if (!res.ok) {
        if (res.status === 400) {
          renderError({
            title: "Invalid reference",
            text: "Tracking references look like LMD-XXXXXX. Double-check what your vendor sent you.",
          });
        } else if (res.status === 404) {
          renderError({
            title: "Delivery not found",
            text: "We couldn't find a delivery with that reference. Check for typos, or ask your vendor to share it again.",
          });
        } else if (res.status === 429) {
          renderError({
            title: "Too many lookups",
            text: "Please wait a few minutes before trying again.",
          });
        } else {
          renderError({
            title: "Something went wrong",
            text: body.message || "Please try again in a moment.",
          });
        }
        return;
      }

      saveRecent(ref);
      renderRecent();
      renderResult(body.data);
    } catch (err) {
      renderError({
        title: "Connection error",
        text: "Check your internet connection and try again.",
      });
    } finally {
      button.disabled = false;
    }
  }

  // ---- Form submit ----
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    lookup(input.value);
  });

  // ---- Auto-lookup if ?ref= present ----
  const urlRef = new URLSearchParams(location.search).get("ref");
  if (urlRef) {
    input.value = urlRef.toUpperCase();
    lookup(urlRef);
  } else {
    renderRecent();
    input.focus();
  }
})();