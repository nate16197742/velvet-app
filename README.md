# Velvet — Creator Subscription Platform (Web + Direct APK + Google Play AAB)

Velvet has three parts:

- `backend/` — Express API with Prisma (SQLite): accounts, posts, feed, PPV unlocks, subscriptions, Stripe card checkout, NOWPayments crypto checkout, and AI Studio drafts.
- `web/` — Next.js static app (landing, login, register, feed, AI Studio). It also builds into the Android app.
- `.github/workflows/` — `deploy-pages.yml` publishes the website to GitHub Pages. `build-android.yml` builds the APK and AAB when you run it by hand.

Card and crypto checkout run in **sandbox mode** until you add live keys. In sandbox mode, paying unlocks the item immediately and no money moves.

## 1. Run Locally

Backend:

```bash
cd backend
cp .env.example .env        # then set JWT_SECRET (required)
npm install
npx prisma db push          # creates prisma/dev.db (SQLite)
npm run build
npm start                   # http://127.0.0.1:4002
```

Frontend (new terminal):

```bash
cd web
cp .env.example .env.local  # optional; dev mode defaults to http://127.0.0.1:4002
npm install
npm run dev                 # http://localhost:3000
```

Notes:
- The API refuses to start when `JWT_SECRET` is missing.
- Prices are read from the database. A client cannot change the amount of an order.
- Gemini AI Studio needs `GEMINI_API_KEY` in `backend/.env`. Other features work without it.
- `docker-compose.yml` (Postgres) is no longer used by the backend.

## 2. Deploy the Backend (Public API)

The backend is a normal Node server. It listens on `0.0.0.0` and uses `PORT` from the host.

Build command: `npm install && npx prisma generate && npm run build`
Start command: `npm start`
One-time database setup (or add it to the build command): `npx prisma db push`
Health check path: `/health`

### Required environment variables

| Name | Example | Notes |
| --- | --- | --- |
| `JWT_SECRET` | long random string | Required. The server exits without it. |
| `DATABASE_URL` | `file:/data/velvet.db` | SQLite file. Use an absolute path on a persistent disk. |
| `FRONTEND_URL` | `https://nate16197742.github.io/velvet-app` | Where checkout returns after payment. |
| `PUBLIC_BACKEND_URL` | `https://velvet-api.onrender.com` | Public URL of this API. Used for crypto IPN callbacks. |
| `PORT` | set by the host | Default is 4002. |

Optional (leave empty for sandbox mode):

| Name | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Velvet AI Studio |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Live card checkout + webhook |
| `NOWPAYMENTS_API_KEY`, `NOWPAYMENTS_IPN_SECRET` | Live crypto checkout + webhook |

### Hosts

- **Render:** The repo has a Blueprint (`render.yaml`) with two services: the API (`velvet-api-terrohub`, directory `backend`) and the website (`velvet-web-terrohub`, static export of `web/`). Open `https://render.com/deploy?repo=https://github.com/nate16197742/velvet-app`, sign in to Render, and click **Apply**. The API is at `https://velvet-api-terrohub.onrender.com` and the website is at `https://velvet-web-terrohub.onrender.com`. The Blueprint uses free plans, so the SQLite database resets when the API redeploys, restarts, or spins down. To keep data, use a paid API plan and attach a persistent disk at `/data` with `DATABASE_URL=file:/data/velvet.db`. Disks are not mounted during builds, so on a paid service move `npx prisma db push --skip-generate` from `buildCommand` to `preDeployCommand`. Add optional keys (`GEMINI_API_KEY`, Stripe, NOWPayments) in the Render dashboard.
- **Railway:** New service from this repo, Root Directory `backend`. Add a Volume at `/data` and set `DATABASE_URL=file:/data/velvet.db`. Build: `npm install && npx prisma generate && npm run build && npx prisma db push`. Start: `npm start`.
- **Fly.io:** Add a volume (`fly volumes create velvet_data --size 1`), mount it at `/data`, set `DATABASE_URL=file:/data/velvet.db`, and run `npx prisma db push` as a release command.

SQLite needs a persistent disk. Without one, the database resets on each deploy.

### CORS and URLs

- The API allows cross-origin requests from any origin (`cors({ origin: true, credentials: true })`). This lets both the GitHub Pages site and the Android WebView call it.
- Set `FRONTEND_URL` to the GitHub Pages URL so Stripe and NOWPayments return users to the site.
- Set `PUBLIC_BACKEND_URL` to the API public URL so NOWPayments can call `/crypto/webhook`.

### Payment provider setup (live mode)

Card (Stripe):
1. Set `STRIPE_SECRET_KEY` in the backend env.
2. Create a Stripe webhook for `POST /card/webhook` (events `checkout.session.completed`, `invoice.paid`) and set `STRIPE_WEBHOOK_SECRET`.

Crypto (NOWPayments):
1. Set `NOWPAYMENTS_API_KEY` and `NOWPAYMENTS_IPN_SECRET`.
2. The IPN callback uses `PUBLIC_BACKEND_URL + /crypto/webhook`.

Webhooks without a valid signature are rejected.

## 3. Deploy the Website (GitHub Pages)

The repo includes `.github/workflows/deploy-pages.yml`. On each push to `main` that touches `web/`, it builds `web/` with `NEXT_PUBLIC_BASE_PATH=/velvet-app` and publishes it to GitHub Pages:

- Website: `https://nate16197742.github.io/velvet-app/`

One-time setup on GitHub:
1. Repo Settings -> Pages -> Build and deployment -> Source: **GitHub Actions**.
2. Repo Settings -> Secrets and variables -> Actions -> Variables -> New variable `VELVET_API_URL` = your public backend URL (for example `https://velvet-api.onrender.com`).
3. Push to `main` or run the **Deploy Velvet Web to GitHub Pages** workflow by hand.

Without `VELVET_API_URL`, the built site does not call localhost. It shows a red setup banner on every page and the workflow adds a warning to the run summary. Set the variable, then re-run the workflow.

Build-time web variables (see `web/.env.example`):
- `NEXT_PUBLIC_API_URL` — backend URL baked into the site.
- `NEXT_PUBLIC_BASE_PATH` — `/velvet-app` on GitHub Pages; empty for local use and Android.

## 4. Android APK & AAB

Run the **Build Velvet Android APK & Play Store AAB** workflow by hand (Actions -> Run workflow). It is manual only, so pushes to `main` do not trigger it. It uses the same repo variable `VELVET_API_URL`.

Outputs:
- `app-debug.apk` -> send directly to people.
- release AAB -> sign with your upload keystore and upload to Google Play Console.

## 5. Test Steps

```bash
# API health
curl http://127.0.0.1:4002/health

# Register a creator and a fan, then login to get tokens
curl -X POST http://127.0.0.1:4002/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"creator@test.local","username":"creator1","password":"secret123","isCreator":true}'
curl -X POST http://127.0.0.1:4002/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"creator@test.local","password":"secret123"}'

# Sandbox checkout (works without payment keys). The price comes from the database.
curl -X POST http://127.0.0.1:4002/crypto/checkout -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"paymentType":"PPV","targetId":"<postId>"}'
```

On the deployed site: open `https://nate16197742.github.io/velvet-app/`, register, log in, and check the feed loads from your backend.

## 6. Security

- Never commit `.env` files. `.gitignore` ignores them.
- If a Stripe or NOWPayments key was ever pushed to a public repo, rotate it in the provider dashboard now.
- Sandbox confirmation only works when live keys are missing, and only the buyer can confirm their own order.
