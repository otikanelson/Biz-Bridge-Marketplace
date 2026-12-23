# bizzbridge

An open-source marketplace concept for artisans in Lagos, Nigeria. Customers browse services, send a request,
and track it like an online order; artisans accept or decline, and both sides confirm a simple agreement before
the job starts. It runs on sample data and is built in the open.

**Live demo:** https://biz-bridge-marketplace.vercel.app — click **Try as a customer** to look around without signing up.

## What it demonstrates

- **Three pricing models per service:** fixed price, tiered (a price per option, e.g. "Cabinet making"), or negotiable (the artisan quotes).
- **An order lifecycle:** request → artisan accepts or declines → customer confirms an auto-generated sample agreement → customer marks the job complete → review.
- **Two dashboards:** an "orders" view for customers and a seller view for artisans (new requests, jobs, listings, ratings).
- **Email verification without an email provider:** codes land in an in-app _Demo inbox_; a real provider can be plugged in as one file.
- **A one-click demo account** that can use the whole flow but can't change its identity, and resets on a schedule.
- **Advert builder:** artisans compose a mini landing page for each service from blocks (banner, features, image + text, gallery).
- **Lagos-specific data:** LGAs, Naira pricing and local crafts (adire, calabash carving, beadwork…).

## Architecture

```mermaid
flowchart LR
  A[React 19 + Vite SPA<br/>Tailwind, React Router] -->|JSON over HTTPS, JWT| B[Express API<br/>Vercel serverless]
  B --> C[(MongoDB Atlas<br/>Mongoose)]
  B --> D[Mail provider<br/>demo inbox / console]
```

```mermaid
stateDiagram-v2
  [*] --> pending: customer sends request
  pending --> declined: artisan declines
  pending --> cancelled: customer cancels
  pending --> expired: no reply in 7 days
  pending --> awaiting_confirmation: artisan accepts (booking created)
  awaiting_confirmation --> in_progress: customer confirms agreement
  awaiting_confirmation --> cancelled_booking: either side cancels
  in_progress --> completed: customer marks complete
  in_progress --> cancelled_booking: either side cancels
  completed --> [*]: reviews
```

### Design decisions

- **No payments.** Money is arranged directly between customer and artisan. That keeps the project out of escrow and
  regulatory territory and focused on matching, scope and agreement. The agreement is labelled as a sample, not a legal document.
- **Requests and bookings are separate models.** A request is a question ("can you do this?") that can be declined or expire;
  a booking only exists once an artisan says yes. Accepting claims the request with one atomic update, so a double click
  can't create two bookings.
- **Ratings are always recomputed from bookings**, never incremented by hand, so they can't drift and every number on the
  site traces back to a real review.
- **Stale requests are marked `expired`, never deleted** (no TTL index), because history and bookings point at them.
  Expiry is applied lazily when lists are read, so no cron job is needed.
- **Adverts are stored as ordered JSON blocks**, not HTML, so they render safely and stay editable.
- **Serverless-friendly backend:** `src/app.js` builds the app; `server.js` only listens locally. The MongoDB connection is cached across invocations.

## Getting started

Requirements: Node 18+ and MongoDB (local or a free Atlas cluster).

```bash
git clone https://github.com/otikanelson/Biz-Bridge-Marketplace.git
cd Biz-Bridge-Marketplace
cd backend && npm install && cp .env.example .env   # then set MONGO_URI and JWT_SECRET
cd ../frontend && npm install
```

```bash
# terminal 1
cd backend && npm run db:seed && npm run dev   # API on http://localhost:5000
# terminal 2
cd frontend && npm run dev                     # app on http://localhost:5174
```

`npm run db:seed` prints logins for the sample artisans, so you can explore the artisan dashboard too.

### Backend scripts

| Command                                    | What it does                                                                                          |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `npm run dev` / `npm start`                | Run the API (with / without auto-reload)                                                              |
| `npm test`                                 | Integration tests against an in-memory MongoDB (auth, verification, the full order flow, permissions) |
| `npm run db:seed`                          | Add sample artisans, services, adverts, reviews and a demo-customer history. Skips if already seeded  |
| `npm run db:seed -- --fresh`               | Remove existing sample data, then seed again                                                          |
| `npm run db:seed -- --remove`              | Remove all sample data (accounts are flagged `isSample`; real accounts are never touched)             |
| `npm run db:seed -- --demo-only`           | Reset the demo customer and give it a fresh history                                                   |
| `npm run demo:setup`                       | Create the demo customer only                                                                         |
| `npm run demo:reset -- --confirm`          | Clear the demo customer's activity (dry run without `--confirm`)                                      |
| `npm run user:verify -- --email you@x.com` | Mark one account's email as verified                                                                  |
| `npm run data:purge`                       | Remove the old pre-2026 seed accounts by email (dry run by default)                                   |

### Environment variables (backend)

| Variable                           | Required   | Notes                                                           |
| ---------------------------------- | ---------- | --------------------------------------------------------------- |
| `MONGO_URI`                        | yes        | MongoDB connection string                                       |
| `JWT_SECRET`                       | yes        | Any long random string. The server refuses to start without it  |
| `FRONTEND_URL` / `ALLOWED_ORIGINS` | production | Origins allowed by CORS (comma-separated for `ALLOWED_ORIGINS`) |
| `EMAIL_VERIFICATION`               | no         | `required` (default) or `off` to skip codes entirely            |
| `MAIL_PROVIDER`                    | no         | `demo` (default: in-app inbox) or `console`                     |
| `DEMO_LOGIN_ENABLED`               | no         | `true` shows the "Try as a customer" button                     |
| `DEMO_CUSTOMER_EMAIL`              | no         | Defaults to `demo.customer@bizzbridge.local`                    |
| `CRON_SECRET`                      | no         | Enables `GET /api/internal/demo-reset` for a daily Vercel Cron  |
| `SEED_PASSWORD`                    | no         | Password for sample accounts; random if unset                   |

Frontend: `VITE_API_BASE_URL` (e.g. `http://localhost:5000/api`).

## Authentication & email verification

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

Unverified users can log in and browse; sending or accepting requests and publishing services requires a verified email.
To use real email, add `backend/src/services/mail/providers/<name>.js` exporting `send({ to, subject, text, html })`
and set `MAIL_PROVIDER=<name>`.

## API overview

| Area      | Endpoints                                                                                                                                      |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth      | `POST /api/auth/register/customer`, `/register/artisan`, `/login`, `/demo-login`, `/verify-email`, `/resend-verification` · `GET /api/auth/me` |
| Services  | `GET /api/services?search=&category=&location=&sort=price_low\|price_high\|rating\|newest` · `GET /api/services/:id` · artisan CRUD            |
| Requests  | `POST /api/service-requests` · `GET /mine` · `GET /inbox` · `POST /:id/accept` · `/:id/decline` · `/:id/cancel`                                |
| Bookings  | `GET /api/bookings/mine` · `GET /work` · `GET /:id` · `POST /:id/confirm` · `/:id/complete` · `/:id/cancel` · `/:id/review`                    |
| Dashboard | `GET /api/dashboard/summary` (counts, items needing attention, rating)                                                                         |

## Deployment (Vercel)

Deploy `backend/` and `frontend/` as two Vercel projects. Set the backend variables above (at least `MONGO_URI`,
`JWT_SECRET`, `FRONTEND_URL`, `DEMO_LOGIN_ENABLED=true`), then run `npm run db:seed` once against the production database.
Set `CRON_SECRET` to let the included daily cron reset the demo account. Note: uploaded images are stored on local disk,
which doesn't persist on Vercel; moving uploads to object storage (e.g. Cloudinary) is the next step.

## Known limitations & next steps

- Image uploads need object storage to persist in serverless hosting.
- No real-time messaging; customers and artisans communicate through request notes for now.
- JWT is stored in `localStorage` (fine for a demo; an httpOnly cookie would be the production choice).
- Password reset will follow once a real email provider is configured.

## Demo & data notice

Listings marked **Sample** are invented for the demo, including their reviews. Data may be reset. Please don't enter
real personal information.

## Credits

Built by {{DEV_NAME}} and {{CODEV_NAME}}. Details live in `frontend/src/config/credits.js` and on the [About](https://biz-bridge-marketplace.vercel.app/about) page.

## License

MIT — see [LICENSE](LICENSE).
