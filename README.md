# Last Mile — Delivery Management for Nigerian Small Vendors

Last Mile is a production-ready web application connecting small online vendors (WhatsApp sellers, Instagram brands, Facebook Marketplace merchants) with verified dispatch riders. Built for the Nigerian market, it replaces ad-hoc rider WhatsApp groups with centralized dispatch featuring rider verification, 8-stage delivery tracking, recipient confirmation codes, and complete audit trails.

**Live demo:** deployed on Render at your-app.onrender.com

## The problem

Nigerian vendors lose packages to unverified riders with no accountability. Last Mile fixes this with: identity-verified riders (government ID + vehicle registration + admin approval), real-time status updates across eight tracked stages, public tracking pages buyers access without an account, recipient confirmation codes that prevent fake deliveries, and dispute resolution backed by timestamped audit logs.

## Features

- **Three role-based dashboards** — vendor, rider, admin — tailored to each role's daily workflow
- **Delivery lifecycle** — pending → assigned → accepted → picked up → in transit → delivered, with per-stage timestamps
- **Rider verification** — document upload (NIN, driver's license, vehicle registration via Cloudinary), admin approval gate, availability toggle
- **Assignment center** — admin matches pending deliveries with approved available riders, workload-aware
- **Payment recording** — vendor confirms cash-on-delivery with dispute flagging
- **Reviews and ratings** — vendor rates rider after delivered orders; ratings drive rider priority
- **Notifications** — in-app feed with unread counts
- **Analytics and CSV exports** — 12-month trends, completion rates, downloadable delivery history
- **Public tracking** — buyers enter their reference (LMD-XXXXXX) on a public page, no account needed
- **PWA** — installable on Android, iOS, and desktop with offline shell

## Tech stack

Node.js · Express.js · MongoDB Atlas · Mongoose · JWT (httpOnly cookies) · bcrypt · Cloudinary · HTML5 · CSS3 · Vanilla JavaScript · Chart.js · Render

## Security

Bcrypt password hashing (cost 12) · JWT access + refresh tokens with rotation · passwordChangedAt invalidation · express-validator on every endpoint · Helmet CSP · express-rate-limit · role-based authorization enforced server-side · explicit allowlist projections · HTML escaping · audit logging · secure cookies (httpOnly + SameSite).

## Quick start

git clone <repo>
cd last-mile-delivery
npm install
cp .env.example .env

fill in MONGODB_URI, JWT secrets, Cloudinary keys
npm run seed:admin
npm run dev
