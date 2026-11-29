/* public/assets/js/ui.js
   Toast notifications, minimal modal helper, and skeleton utilities. */
(function () {
  function ensureContainer() {
    let el = document.querySelector(".toast-container");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast-container";
      document.body.appendChild(el);
    }
    return el;
  }

  function toast(message, type) {
    type = type || "info";
    const container = ensureContainer();
    const el = document.createElement("div");
    el.className = "toast " + type;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 200ms";
      setTimeout(() => el.remove(), 200);
    }, 4000);
  }

  function modal({ title, body, confirmLabel, onConfirm, danger }) {
    const overlay = document.createElement("div");
    overlay.style.cssText =
      "position:fixed;inset:0;background:rgba(16,29,44,0.5);display:flex;align-items:center;justify-content:center;z-index:200;padding:16px;";

    const card = document.createElement("div");
    card.style.cssText =
      "background:var(--white);padding:32px;border-radius:12px;max-width:440px;width:100%;box-shadow:0 20px 48px rgba(0,0,0,0.2);";
    card.innerHTML =
      '<h3 style="font-family:var(--font-display);font-size:1.25rem;margin-bottom:12px;color:var(--navy)">' +
      (title || "") +
      '</h3><div style="color:var(--slate);margin-bottom:24px;">' +
      (body || "") +
      '</div>';

    const actions = document.createElement("div");
    actions.style.cssText = "display:flex;gap:8px;justify-content:flex-end;";

    const cancel = document.createElement("button");
    cancel.className = "btn btn-ghost";
    cancel.textContent = "Cancel";
    cancel.onclick = () => overlay.remove();

    const confirm = document.createElement("button");
    confirm.className = "btn " + (danger ? "btn-secondary" : "btn-primary");
    confirm.textContent = confirmLabel || "Confirm";
    confirm.onclick = () => {
      overlay.remove();
      if (onConfirm) onConfirm();
    };

    actions.appendChild(cancel);
    actions.appendChild(confirm);
    card.appendChild(actions);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
  }

  window.UI = { toast, modal };
})();