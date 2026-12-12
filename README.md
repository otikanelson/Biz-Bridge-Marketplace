# BizBridge

> BizBridge is an open-source marketplace concept for Lagos artisans. It explores how flexible pricing, structured service requests and simple agreements could help independent craftspeople find and manage work. It's a working demo built in the open.

## Overview

The platform demonstrates fixed, negotiable, and tiered pricing models; service requests and bookings with auto-generated sample agreements; detailed service portfolios; and location-based discovery by Lagos LGA. This is a working prototype you can read, run, and build on.

## Key Features

- **Multiple pricing models**: Fixed rates, negotiable pricing, tiered by category
- **Service requests & bookings**: Customers describe needs; artisans bid or negotiate terms
- **Sample agreements**: Auto-generated templates for scope, price, timeline
- **Portfolios**: Artisans showcase detailed work
- **Lagos location mapping**: Services tagged by LGA and locality
- **26+ craft categories**: From woodworking to traditional textile arts
- **Role-based access**: Customer and artisan interfaces

## Tech Stack

**Frontend**: React 19 | Vite | TailwindCSS | React Router | Axios

**Backend**: Node.js | Express.js | MongoDB | Mongoose | JWT | Multer | Bcrypt

## Getting Started

### Prerequisites

- Node.js (v18+)
- MongoDB (v5+)

### Installation

```bash
git clone https://github.com/otikanelson/Biz-Bridge-Marketplace.git
cd Biz-Bridge-Marketplace

# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### Environment Setup

**Backend** (`.env`):
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/bizbridge
JWT_SECRET=your_super_secret_jwt_key_here
FRONTEND_URL=http://localhost:5174
MAX_FILE_SIZE=5000000
```

**Frontend** (`.env`):
```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_APP_ENV=development
```

### Running Locally

```bash
# Backend
cd backend && npm run dev

# Frontend (in another terminal)
cd frontend && npm run dev
```

Visit http://localhost:5174

## Available Scripts

**Backend**
- `npm run dev` — Development with nodemon
- `npm start` — Production server
- `npm run data:purge` — Purge seed data (see "Cleaning demo data" below)
- `npm run seed:adverts` — Seed adverts for specific services
- `npm test` — Run tests
- `npm run migrate` — Run database migrations

**Frontend**
- `npm run dev` — Development server
- `npm run build` — Production build
- `npm run preview` — Preview production build

## Cleaning demo data

The database may contain demo accounts and services from seed scripts. To view and remove them:

```bash
# List every user, with [seed] markers
node backend/src/scripts/purge-seed-data.js --list

# Dry run: show what would be deleted
node backend/src/scripts/purge-seed-data.js

# Add extra targets beyond the known seed list
node backend/src/scripts/purge-seed-data.js --email test@example.com

# Actually delete (requires explicit confirmation)
node backend/src/scripts/purge-seed-data.js --confirm
```

The purge script:
- Never deletes by "everything except" logic — only explicit, listed ids
- Cascades safely: deletes users → their services → associated requests → associated bookings
- Cleans references on real users (removes deleted items from their arrays)
- Clears auto-generated adverts on remaining services
- Uses MongoDB transactions when available for safety

Do not delete seed accounts if you plan to demonstrate the app. See `.kiro/steering/content-honesty.md` for how demo data should be labeled.

## Project Structure

```
Biz-Bridge-Marketplace/
├── backend/           # Node.js/Express API
│   ├── src/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   └── scripts/    # Maintenance scripts (purge, seed)
│   │   └── utils/
├── frontend/          # React/Vite app
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── config/
│   │   ├── pages/
│   │   └── utils/
└── docs/              # Documentation
```

## API Overview

**Auth**
- `POST /api/auth/register/customer` — Register as customer
- `POST /api/auth/register/artisan` — Register as artisan
- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Get current user

**Services**
- `GET /api/services` — List services
- `POST /api/services` — Create service (artisan)
- `GET /api/services/:id` — Get service details

**Bookings**
- `GET /api/bookings` — Get user's bookings
- `POST /api/bookings` — Create booking

See [docs/Documentation.md](docs/Documentation.md) for full reference.

## Deployment

[docs/Deployment-Guide.md](docs/Deployment-Guide.md) covers deployment to production.

**Current deployments**:
- Frontend: https://biz-bridge-marketplace.vercel.app
- Backend: https://biz-bridge-marketplacebackend.vercel.app

## Demo & Data Notice

- **This is a demo.** BizBridge does not process payments, handle money, or provide insurance.
- **Sample data**: The database may be reset at any time.
- **Don't enter real personal information** — it's a working prototype.
- Generated agreements are templates, not legal documents.

## Credits

Built by {{DEV_NAME}} and {{CODEV_NAME}}.

See [About](https://biz-bridge-marketplace.vercel.app/about) for more information.

## License

MIT — see [LICENSE](LICENSE) for details.

