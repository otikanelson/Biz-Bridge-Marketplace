# bizzbridge mobile

The bizzbridge website as an Android and iOS app. Expo SDK 58, TypeScript, Expo Router. It uses the same API,
accounts, addresses and colours as the website.

## Run it

```bash
# 1. The API (from the repo root). Needs MongoDB and backend/.env, see the main README.
cd backend && npm install && npm run db:seed && npm run dev

# 2. The app, in another terminal
cd mobile && npm install && npx expo start
```

Scan the QR code with Expo Go, or press `a` for an Android emulator. The phone and computer must be on the same Wi-Fi.
While developing, the app finds the API by itself at port 5000 of the computer running `expo start`. To use another
API, copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL`, then restart with `npx expo start -c`.

If the app opens but nothing loads, Windows Firewall is usually blocking port 5000: allow Node.js on private networks.

| Command | What it does |
| --- | --- |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Unit tests |

## Deploy the backend first

The app needs the endpoints added in this change (`docs/Mobile-API.md`). Against the older deployed API you can browse,
log in and manage orders, but messages, notifications, saved items, reviews and account deletion fail.

Set these on Vercel:

- `CLOUDINARY_URL` for photo uploads. Vercel's disk is read-only, so photos can't be saved without it. This fixes the website too.
- `MAIL_PROVIDER=resend`, `RESEND_API_KEY`, `MAIL_FROM` for real email. "Forgot password" only appears once this is on.

## Where things are

```
src/app/          one file per screen; the path is the address, same as the website
src/components/   ui (buttons, inputs, sheets), layout, home, services, orders
src/api/          calls to the backend
src/hooks/        queries.ts holds every server read
src/lib/          formatting, order logic, validation, push, navigation
src/context/      login state, toasts
src/theme/        colours (light and dark) and fonts
```

| Website | App |
| --- | --- |
| `/`, `/services`, `/services/:id`, `/profile/:id`, `/about` | same |
| `/dashboard` | same: orders for customers, seller dashboard for artisans |
| `/ServicesAdd`, `/ServicesAdd/:id`, `/ServicesManagement`, `/profile/edit` | same |
| advert step in ServicesAdd | `/advert/:serviceId` |
| request dialog | `/services/:id/request` |
| order cards | also `/orders/request/:id` and `/orders/booking/:id` |
| not on the website | `/messages`, `/notifications`, `/saved`, `/addresses`, `/settings`, `/report`, `/forgot-password`, `/welcome` |

## Build and publish

```bash
npx eas-cli@latest login
npx eas-cli@latest init                                     # creates the project and its id
npx eas-cli@latest build -p android --profile preview       # an APK to install directly
npx eas-cli@latest build -p android --profile production    # an AAB for Google Play
```

`eas init` needs `extra.eas.projectId` in `app.json` to be filled in; if it doesn't do that itself, paste the id there.

**Push notifications** need that project id and a real build. They don't work in Expo Go on Android. Android also needs
Firebase credentials: https://docs.expo.dev/push-notifications/fcm-credentials/

**Before the stores**

- Publish a privacy policy page and add its address to both store listings.
- Someone has to read the `reports` collection in MongoDB; there is no admin screen for it.
- Change `com.bizzbridge.mobile` in `app.json` now if you want another id. It is fixed after the first release.
- For website links to open the app, host `/.well-known/assetlinks.json` (Android) and
  `/.well-known/apple-app-site-association` (iOS) on the website.

  Images:
  <img width="591" height="1280" alt="bizzbridge-app-ad" src="https://github.com/user-attachments/assets/d6fa3a69-fdf2-4959-889e-8813e42fc1cc" />

