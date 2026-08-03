# TAGID-RF

[![Backend CI](https://github.com/ColombusAH/propagation-be/actions/workflows/backend-ci.yml/badge.svg)](https://github.com/ColombusAH/propagation-be/actions/workflows/backend-ci.yml)
[![Frontend CI](https://github.com/ColombusAH/propagation-be/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/ColombusAH/propagation-be/actions/workflows/frontend-ci.yml)

RFID/UHF platform for retail. One tag per product drives four capabilities:

| Capability | What it does |
|---|---|
| **Theft prevention** | Fixed readers scan continuously; the exit gate flags any tag not marked paid |
| **Tag ↔ product linking** | Encode, print and bind a tag to a SKU in one pass, at the store or the production line |
| **In-store sales** | Customer scans QR or drops items in a *bath* reader, pays in-app, tags flip to paid |
| **Inventory & BI** | Continuous stock counts, shrinkage reports, per-store and per-network analytics |

See [Tagid-RF/DESIGN.md](Tagid-RF/DESIGN.md) for the system and screen architecture, and
[Tagid-RF/UX-UI.md](Tagid-RF/UX-UI.md) for the UX flows and design system.

## Repository layout

```
Tagid-RF/
├── be/        FastAPI + Prisma/PostgreSQL backend, RFID reader drivers
├── web/       React 18 + TypeScript + Vite operator & customer web app (RTL Hebrew)
├── mobile/    React Native + Expo customer app
└── docs/      Reader protocol notes, setup and troubleshooting guides
```

Hardware: Chafon UHF readers (M100/M200/M300/M400, CF-H906) over TCP, USB-RS232 or cellular.
Vendor SDKs and manuals live under [Tagid-RF/be/Files/](Tagid-RF/be/Files/).

## Quick start

Backend — from `Tagid-RF/be/`:

```bash
python -m venv .venv && source .venv/Scripts/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python scripts/db.py generate                            # Prisma client
python scripts/db.py deploy                              # apply migrations
uvicorn app.main:app --reload                            # http://localhost:8000, docs at /docs
```

Web — from `Tagid-RF/web/`:

```bash
npm install
npm run dev            # http://localhost:5001, proxies /api and /ws to :8000
npm test               # vitest
npm run test:e2e       # Playwright
```

Mobile — from `Tagid-RF/mobile/`:

```bash
npm install
npx expo start
```

Everything at once, from `Tagid-RF/`:

```bash
docker compose up -d   # Postgres + backend + web
```

## Deployment

Railway, driven by `Tagid-RF/be/railway.toml` and the root `Procfile`. Set `SECRET_KEY` and
`DATABASE_URL` in the Railway dashboard; see [RAILWAY-CONFIG.md](RAILWAY-CONFIG.md).

## License

Proprietary and confidential.
