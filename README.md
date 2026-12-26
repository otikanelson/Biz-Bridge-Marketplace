<div align="center">

<img src="mobile/assets/images/icon.png" width="128" alt="bizzbridge logo: a mirrored red B beside a white B">

# bizzbridge

**An open-source marketplace for artisans in Lagos, Nigeria, on the web, Android and iOS.**

Customers find a craftsperson, send a request and track it like an online order.<br>
Artisans quote, accept and manage the work from one dashboard.

[![CI](https://github.com/otikanelson/BizzBridge/actions/workflows/ci.yml/badge.svg)](https://github.com/otikanelson/BizzBridge/actions/workflows/ci.yml)
![React 19](https://img.shields.io/badge/React-19-ef4444?logo=react&logoColor=white&labelColor=111827)
![Expo SDK 58](https://img.shields.io/badge/Expo-SDK_58-ef4444?logo=expo&logoColor=white&labelColor=111827)
![Express and MongoDB](https://img.shields.io/badge/API-Express_+_MongoDB-ef4444?logo=mongodb&logoColor=white&labelColor=111827)
[![MIT license](https://img.shields.io/badge/License-MIT-fbbf24?labelColor=111827)](LICENSE)

[**Live demo**](https://bizzbridge.vercel.app) ·
[Mobile app](#the-mobile-app) ·
[Features](#features) ·
[Getting started](#getting-started) ·
[Architecture](#architecture) ·
[API](#api-overview) ·
[Deployment](#deployment)

<img src="frontend/src/assets/pottery.jpg" width="15.2%" alt="A potter at work in a sunlit studio">
<img src="frontend/src/assets/baskets.jpg" width="23.9%" alt="Handwoven baskets with dark geometric patterns">
<img src="frontend/src/assets/ceramics.jpg" width="15.2%" alt="Blue and white hand-painted ceramics">
<img src="frontend/src/assets/abstractArt.jpg" width="23.3%" alt="Abstract painting in orange, blue and red">
<img src="frontend/src/assets/mosaic.jpg" width="15.4%" alt="Colourful painting of a crowd of figures">

</div>

## Try it

<img src="frontend/src/assets/announcement.png" align="right" width="150" alt="">

Open **[bizzbridge.vercel.app](https://bizzbridge.vercel.app)** and click **Try as a customer**. There is nothing to
sign up for: you get a shared demo account with orders at every stage, and it resets daily.

To see the artisan side, [run it locally](#getting-started). Seeding the database prints logins for the sample artisans.

> [!NOTE]
> This is a demo. Listings marked **Sample** are invented, including their reviews, and data may be reset at any time.
> bizzbridge does not handle payments. Please don't enter real personal information.

<br clear="right">

## The mobile app

<div align="center">

<img src="bizzbridge-app-ad.jpeg" width="18.6%" alt="Welcome screen with buttons to browse services or join as an artisan">
<img src="bizzbridge-app-home.jpeg" width="17.5%" alt="Home screen with search, featured services and categories">
<img src="bizzbridge-app-services.jpeg" width="19.3%" alt="List of services with ratings, prices and locations">
<img src="bizzbridge-app-service.jpeg" width="19.1%" alt="A metalwork service with three priced options and a request button">
<img src="bizzbridge-app-dash.jpeg" width="19.5%" alt="Artisan dashboard with job counts and a new request to accept or decline">

<sub>Welcome · Home · Services · Service details · Artisan dashboard</sub>

</div>

The app shares its accounts and data with the website. It adds chat about each request, push notifications, saved
services, dark mode, blocking and reporting, password reset and account deletion.

The code is in [`mobile/`](mobile) and in its own repo,
[Bizzbridge-mobile-app](https://github.com/otikanelson/Bizzbridge-mobile-app).

## Features

| Feature | What it does |
| --- | --- |
| **Three ways to price** | Fixed, negotiable (the artisan quotes) or tiered, with a price per option such as "Cabinet making". |
| **Orders you can follow** | Request, acceptance, agreement, work in progress, completion, review. Each step is visible to both sides. |
| **Simple agreements** | A sample agreement with scope, price and timeline is generated for the customer to confirm before work starts. |
| **Two dashboards** | Orders for customers; new requests, jobs, listings and ratings for artisans. |
| **Advert builder** | Artisans build a small landing page per service from blocks: banner, features, image with text, gallery. |
| **Made for Lagos** | Search by LGA, prices in Naira, and 26 craft categories including adire, beadwork and calabash carving. |
| **Email verification** | Six-digit codes go to an in-app demo inbox, the server log, or real email through Resend. |

## How an order works

```mermaid
stateDiagram-v2
  state "cancelled" as cancelled_booking
  [*] --> pending: customer sends request
  pending --> declined: artisan declines
  pending --> cancelled: customer cancels
  pending --> expired: no reply in 7 days
  pending --> awaiting_confirmation: artisan accepts (booking created)
  awaiting_confirmation --> in_progress: customer confirms agreement
  awaiting_confirmation --> cancelled_booking: either side cancels
  in_progress --> completed: customer marks complete
  in_progress --> cancelled_booking: either side cancels
  completed --> [*]: review
```

## Getting started

You need **Node 22** and **MongoDB**, either local or a free Atlas cluster.

**1. Install**

```bash
git clone https://github.com/otikanelson/BizzBridge.git
cd BizzBridge
cd backend && npm install && cp .env.example .env   # then set MONGO_URI and JWT_SECRET
cd ../frontend && npm install
cd ../mobile && npm install                         # only if you want the app
```

**2. Run**, with each command in its own terminal, starting from the repo root

```bash
cd backend && npm run db:seed && npm run dev   # API on http://localhost:5000
cd frontend && npm run dev                     # website on http://localhost:5174
cd mobile && npx expo start                    # scan the QR code with Expo Go
```

Your phone and computer must be on the same Wi-Fi. [mobile/README.md](mobile/README.md) covers emulators, store builds
and push notifications.

<details>
<summary><b>Backend scripts</b></summary>

<br>

| Command | What it does |
| --- | --- |
| `npm run dev` / `npm start` | Run the API, with or without auto-reload |
| `npm test` | Integration tests against an in-memory MongoDB |
| `npm run db:seed` | Add sample artisans, services, adverts, reviews and a demo-customer history. Skips if already seeded |
| `npm run db:seed -- --fresh` | Remove existing sample data, then seed again |
| `npm run db:seed -- --remove` | Remove all sample data. Real accounts are never touched |
| `npm run db:seed -- --demo-only` | Reset the demo customer and give it a fresh history |
| `npm run demo:setup` | Create the demo customer only |
| `npm run demo:reset -- --confirm` | Clear the demo customer's activity (dry run without `--confirm`) |
| `npm run user:verify -- --email you@x.com` | Mark one account's email as verified |
| `npm run data:purge` | Remove the old pre-2026 seed accounts by email (dry run by default) |

</details>

<details>
<summary><b>Environment variables</b></summary>

<br>

**Backend** (`backend/.env`)

| Variable | Required | Notes |
| --- | --- | --- |
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Any long random string. The server refuses to start without it |
| `FRONTEND_URL` / `ALLOWED_ORIGINS` | production | Origins allowed by CORS (comma-separated for `ALLOWED_ORIGINS`) |
| `CLOUDINARY_URL` | on Vercel | Stores photo uploads. Without it, photos are saved to `backend/uploads` |
| `EMAIL_VERIFICATION` | no | `required` (default) or `off` to skip codes entirely |
| `MAIL_PROVIDER` | no | `demo` (default, in-app inbox), `console` or `resend` |
| `RESEND_API_KEY` / `MAIL_FROM` | with `resend` | Your Resend key and a sender on a verified domain |
| `DEMO_LOGIN_ENABLED` | no | `true` shows the "Try as a customer" button |
| `DEMO_CUSTOMER_EMAIL` | no | Defaults to `demo.customer@bizzbridge.local` |
| `CRON_SECRET` | no | Enables `GET /api/internal/demo-reset` for the daily Vercel Cron |
| `SEED_PASSWORD` | no | Password for sample accounts; random if unset |

[backend/.env.example](backend/.env.example) also lists the switches for mobile app versions and maintenance mode.

**Website:** `VITE_API_BASE_URL`, for example `http://localhost:5000/api`

**Mobile app:** `EXPO_PUBLIC_API_URL`. Leave it empty in development and the app finds the API on your computer.

</details>

## Architecture

```mermaid
flowchart LR
  W[Website<br/>React 19, Vite, Tailwind] -->|JSON over HTTPS, JWT| B[Express API<br/>Vercel serverless]
  M[Mobile app<br/>Expo, React Native, TypeScript] -->|JSON over HTTPS, JWT| B
  B --> C[(MongoDB Atlas<br/>Mongoose)]
  B --> D[Email<br/>demo inbox, console or Resend]
  B --> E[Photos<br/>Cloudinary or local disk]
  B --> F[Expo push service]
```

```
backend/    Express API, Mongoose models, seed scripts, integration tests
frontend/   the website
mobile/     the Android and iOS app
```

<details>
<summary><b>Design decisions</b></summary>

<br>

- **No payments.** Money is arranged directly between customer and artisan. That keeps the project out of escrow and
  regulatory territory and focused on matching, scope and agreement.
- **Requests and bookings are separate models.** A request is a question ("can you do this?") that can be declined or
  expire. A booking only exists once an artisan says yes. Accepting claims the request in one atomic update, so a double
  click can't create two bookings.
- **Ratings are always recomputed from bookings**, never incremented by hand, so they can't drift.
- **Stale requests are marked `expired`, never deleted**, because history and bookings point at them. Expiry is applied
  when lists are read, so it needs no cron job.
- **Adverts are stored as ordered JSON blocks**, not HTML, so they render safely and stay editable.
- **The backend is built for serverless.** `src/app.js` builds the app and `server.js` only listens locally. The MongoDB
  connection is cached across invocations.

</details>

<details>
<summary><b>How email verification works</b></summary>

<br>

```mermaid
sequenceDiagram
  participant U as Visitor
  participant API as API
  participant M as Mail provider (demo)
  U->>API: POST /auth/register/customer
  API->>API: create user, hash 6-digit code (SHA-256), expires in 10 min
  API->>M: send code
  M-->>U: shown in the Demo inbox on /verify-email
  U->>API: POST /auth/verify-email {code}
  API-->>U: verified (5 attempts max, 60 s resend cooldown)
```

Unverified users can log in and browse. Sending or accepting requests and publishing services requires a verified email.
To add another provider, create `backend/src/services/mail/providers/<name>.js` exporting
`send({ to, subject, text, html })` and set `MAIL_PROVIDER=<name>`.

</details>

## API overview

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register/customer`, `/register/artisan`, `/login`, `/demo-login`, `/verify-email`, `/forgot-password` · `GET /api/auth/me` |
| Services | `GET /api/services?search=&category=&location=&sort=` · `GET /api/services/:id` · create, edit and delete for artisans |
| Requests | `POST /api/service-requests` · `GET /mine`, `/inbox` · `POST /:id/accept`, `/:id/decline`, `/:id/cancel` |
| Bookings | `GET /api/bookings/mine`, `/work`, `/:id` · `POST /:id/confirm`, `/:id/complete`, `/:id/cancel`, `/:id/review` |
| Dashboard | `GET /api/dashboard/summary` |
| Messages | `GET /api/messages`, `/:requestId` · `POST /:requestId` |
| Notifications | `GET /api/notifications`, `/unread-count` · `POST /read`, `/devices` |
| Saved services | `GET /api/favourites` · `POST /add`, `/remove` |
| Reports | `POST /api/reports` |

## Deployment

Deploy `backend/` and `frontend/` as two Vercel projects.

1. On the backend, set `MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL`, `CLOUDINARY_URL` and `DEMO_LOGIN_ENABLED=true`.
2. On the frontend, set `VITE_API_BASE_URL` to the backend's address followed by `/api`.
3. Run `npm run db:seed` once against the production database.
4. Set `CRON_SECRET` so the included daily cron can reset the demo account.

For the Android and iOS builds, see [mobile/README.md](mobile/README.md#build-and-publish).

## Known limitations

- Chat checks for new messages every few seconds instead of using a live connection, and isn't on the website yet.
- "Forgot password" is only in the mobile app, and needs `MAIL_PROVIDER` set to `resend` or `console`.
- The website keeps its login token in `localStorage`. The mobile app uses the phone's secure storage.
- Reports have no admin screen. They are read directly in MongoDB.

## Built by

| Name | Role | Links |
| --- | --- | --- |
| **Otika Somto Nelson** | Mobile Developer | [GitHub](https://github.com/otikanelson) · [LinkedIn](https://www.linkedin.com/in/otika-somtochukwu-0318622b2/) · [Portfolio](https://nelsonotika.vercel.app/) |
| **Opara Chukwemeka Victor** | Backend Specialist | [GitHub](https://github.com/whitebl3ck) · [LinkedIn](https://www.linkedin.com/in/vopara/) |

## License

[MIT](LICENSE)
