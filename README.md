# Velvet — Creator Subscription Platform (Web + Direct APK + Google Play AAB)

## 1. Run Locally
1. Start Postgres: `docker-compose up -d`
2. Backend:
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npx prisma db push
   npm run dev
   ```
3. Frontend:
   ```bash
   cd web
   npm install
   npm run dev
   ```

## 2. Build Android APK (Send Directly to People) & AAB (Google Play Store)
1. Deploy `backend/` (Railway/Render) and `web/` (Vercel) so you have live HTTPS URLs.
2. Set `CAPACITOR_SERVER_URL="https://your-velvet-frontend.vercel.app"` in `web/capacitor.config.ts`.
3. Push this repo to GitHub — the included `.github/workflows/build-android.yml` automatically builds:
   - `app-debug.apk` -> Download and send directly to friends/fans on WhatsApp, Telegram, or your website!
   - `app-release.aab` -> Sign with your upload keystore and upload to Google Play Console.
