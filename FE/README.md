# PixelVerse FE

This folder is the Final Evaluation application. The repository root [README](../README.md) is the full guide to features, architecture, algorithms, edge cases, tests, Postman, and team handoff. `CE1/` and `CE2/` remain separate earlier evaluations.

## Start locally

From `FE/`, run `npm ci`, copy `.env.example` to `.env`, fill in private settings, and run `npm run dev`. Keep `VITE_SHOW_FINAL_FEATURES=true` in `.env` to show the complete FE interface. Open `http://127.0.0.1:5173/`. The launcher starts Vite, Express on port 4000, and a local MongoDB server when configured. For separate terminals, use `npm run dev:web` and `npm run dev:api`. The API and database must be available for accounts, cloud projects, Gallery, and collaboration.

## Main paths

| Path | Purpose |
| --- | --- |
| `frontend/react/` | React 19 views and components |
| `frontend/js/` | Editor, image tools, Motion Lab, and browser feature logic |
| `frontend/public/tutorial/` | Shipped tutorial media |
| `backend/` | Express routes, controllers, services, and Mongoose models |
| `api/` | Vercel HTTP and live endpoint adapters |
| `tests/` | Unit and MongoDB integration tests |
| `postman/` | Importable API collections |

## Verify and deploy

Run `npm run build` and `npm test`. Integration tests require `MONGO_TEST_URI` pointing at a **disposable local** database named `pixelverse_m2_integration_test`; the live Room test needs a replica set. Never use production Atlas for tests.

The existing live site is [pixelverse-gilt.vercel.app](https://pixelverse-gilt.vercel.app/). This GitHub push does not deploy the FE source. A future Vercel deployment must select `FE` as its Root Directory and configure private environment values. `VITE_SHOW_FINAL_FEATURES=false` presents the earlier Evaluation 2 subset; the committed template uses `true` for the full FE feature set.

Keep `.env`, local databases, backups, generated output, demo captures, and screenshots out of Git.
