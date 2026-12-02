/* public/assets/js/skeleton.js
   Shared skeleton utilities. Exposes window.Skeletons.
   Usage:
     Skeletons.table(container, 5);      // 5 table rows
     Skeletons.cards(container, 4);      // 4 skeleton cards
     Skeletons.stats(container, 4);      // 4 stat cards
     Skeletons.list(container, 6);       // 6 list items
     Skeletons.detail(container);        // detail-page skeleton
*/

(function () {
  function shimmerStyle() {
    return "background:linear-gradient(90deg,#E5E7EB 25%,#F3F4F6 50%,#E5E7EB 75%);" +
           "background-size:200% 100%;animation:skeletonShimmer 1.4s ease-in-out infinite;" +
           "border-radius:6px;";
  }

  function block(width, height, extra) {
    return '<div style="' + shimmerStyle() + "width:" + (width || "100%") +
           ";height:" + (height || "12px") + ";" + (extra || "") + '"></div>';
  }

  function table(container, rows) {
    rows = rows || 5;
    if (typeof container === "string") container = document.querySelector(container);
    if (!container) return;
    let html = '<table style="width:100%;border-collapse:collapse;">';
    html += '<tbody>';
    for (let i = 0; i < rows; i++) {
      html += '<tr style="border-bottom:1px solid var(--border);">';
      html += '<td style="padding:16px;">' + block("80%", "12px") + '</td>';
      html += '<td style="padding:16px;">' + block("60%", "12px") + '</td>';
      html += '<td style="padding:16px;">' + block("50%", "12px") + '</td>';
      html += '<td style="padding:16px;">' + block("40%", "12px") + '</td>';
      html += '</tr>';
    }
    html += '</tbody></table>';
    container.innerHTML = html;
  }

  function cards(container, count) {
    count = count || 3;
    if (typeof container === "string") container = document.querySelector(container);
    if (!container) return;
    let html = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;">';
    for (let i = 0; i < count; i++) {
      html += '<div class="skeleton-card">';
      html += '<div style="width:40px;height:40px;' + shimmerStyle() + 'border-radius:10px;margin-bottom:14px;"></div>';
      html += block("70%", "16px", "margin-bottom:10px;");
      html += block("100%", "12px", "margin-bottom:6px;");
      html += block("85%", "12px", "margin-bottom:6px;");
      html += block("60%", "12px");
      html += '</div>';
    }
    html += '</div>';
    container.innerHTML = html;
  }

  function stats(container, count) {
    count = count || 4;
    if (typeof container === "string") container = document.querySelector(container);
    if (!container) return;
    let html = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px;">';
    for (let i = 0; i < count; i++) {
      html += '<div class="skeleton-stat">';
      html += '<div class="skeleton-stat-label"></div>';
      html += '<div class="skeleton-stat-value"></div>';
      html += '</div>';
    }
    html += '</div>';
    container.innerHTML = html;
  }

  function list(container, count) {
    count = count || 6;
    if (typeof container === "string") container = document.querySelector(container);
    if (!container) return;
    let html = "";
    for (let i = 0; i < count; i++) {
      html += '<div style="display:flex;gap:14px;padding:16px 0;border-bottom:1px solid var(--border);">';
      html += '<div style="width:36px;height:36px;' + shimmerStyle() + 'border-radius:9px;flex-shrink:0;"></div>';
      html += '<div style="flex:1;">';
      html += block("70%", "13px", "margin-bottom:8px;");
      html += block("90%", "11px", "margin-bottom:6px;");
      html += block("30%", "10px");
      html += '</div></div>';
    }
    container.innerHTML = html;
  }

  function detail(container) {
    if (typeof container === "string") container = document.querySelector(container);
    if (!container) return;
    let html = '<div style="display:grid;grid-template-columns:2fr 1fr;gap:20px;">';
    html += '<div>';
    for (let i = 0; i < 2; i++) {
      html += '<div class="skeleton-card">';
      html += '<div style="width:30%;height:16px;' + shimmerStyle() + 'margin-bottom:16px;"></div>';
      html += block("100%", "12px", "margin-bottom:8px;");
      html += block("90%", "12px", "margin-bottom:8px;");
      html += block("75%", "12px");
      html += '</div>';
    }
    html += '</div>';
    html += '<div>';
    html += '<div class="skeleton-card">';
    html += '<div style="width:50%;height:16px;' + shimmerStyle() + 'margin-bottom:16px;"></div>';
    html += block("100%", "12px", "margin-bottom:8px;");
    html += block("85%", "12px", "margin-bottom:8px;");
    html += block("70%", "12px");
    html += '</div>';
    html += '</div></div>';
    container.innerHTML = html;
  }

  window.Skeletons = { table, cards, stats, list, detail };
})();