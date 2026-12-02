/* public/shared/partials.js
   Injects the site header and footer into elements with id="site-header" / "site-footer". */
(function () {
  const LOGO = "/assets/images/logo.svg";

  const headerHTML =
    '<div class="container">' +
    '<nav class="nav">' +
    '<a href="/" class="nav-brand">' +
    '<img src="' +
    LOGO +
    '" alt="">' +
    "<span>Last Mile</span>" +
    "</a>" +
    '<div class="nav-links" id="nav-links">' +
    '<a href="/pages/how-it-works">How it works</a>' +
    '<a href="/pages/riders">Become a rider</a>' +
    '<a href="/pages/faq">FAQ</a>' +
    '<a href="/pages/contact">Contact</a>' +
    '<div class="nav-cta">' +
    '<a href="/pages/login" class="btn btn-ghost btn-sm">Log in</a>' +
    '<a href="/pages/register-vendor" class="btn btn-primary btn-sm">Get started</a>' +
    "</div>" +
    "</div>" +
    '<button class="nav-toggle" aria-label="Menu" onclick="document.getElementById(\'nav-links\').classList.toggle(\'open\')">☰</button>' +
    "</nav>" +
    "</div>";

  const footerHTML =
    '<div class="container">' +
    '<div class="footer-grid">' +
    "<div>" +
    '<div class="footer-brand"><img src="' +
    LOGO +
    '" alt=""> Last Mile</div>' +
    '<p class="footer-tagline">Reliable delivery for Nigerian small vendors. Verified riders, transparent tracking, real accountability.</p>' +
    "</div>" +
    "<div>" +
    '<div class="footer-heading">Product</div>' +
    '<ul class="footer-links">' +
    '<li><a href="/pages/how-it-works">How it works</a></li>' +
    '<li><a href="/pages/riders">Become a rider</a></li>' +
    '<li><a href="/track">Track a delivery</a></li>' +
    "</ul>" +
    "</div>" +
    "<div>" +
    '<div class="footer-heading">Company</div>' +
    '<ul class="footer-links">' +
    '<li><a href="/pages/about">About</a></li>' +
    '<li><a href="/pages/contact">Contact</a></li>' +
    '<li><a href="/pages/faq">FAQ</a></li>' +
    "</ul>" +
    "</div>" +
    "<div>" +
    '<div class="footer-heading">Legal</div>' +
    '<ul class="footer-links">' +
    '<li><a href="/pages/privacy">Privacy</a></li>' +
    '<li><a href="/pages/terms">Terms</a></li>' +
    "</ul>" +
    "</div>" +
    "</div>" +
    '<div class="footer-bottom">© ' +
    new Date().getFullYear() +
    " Last Mile Delivery. Built for Nigerian vendors.</div>" +
    "</div>";


  const h = document.getElementById("site-header");
  if (h) h.innerHTML = headerHTML;
  const f = document.getElementById("site-footer");
  if (f) f.innerHTML = footerHTML;
})();
