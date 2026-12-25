# NearMART Backend

Express + MongoDB + Mongoose + Express Session (`connect-mongo`) + Multer backend API for NearMART.

## Requirements
- Node.js 20+ (LTS recommended)
- MongoDB Atlas or local MongoDB instance

## Local Setup

```bash
npm install
cp .env.example .env
# Edit .env with your MONGO_URI, SESSION_SECRET, and CLIENT_URL=http://localhost:3000
npm run dev
```

On Windows PowerShell (if `npm.ps1` is blocked by execution policy), use `npm.cmd`:

```powershell
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run dev
```

## Environment Variables

See `.env.example`:
- `PORT` (default: `5000`)
- `NODE_ENV` (`development` or `production`)
- `MONGO_URI` (required) — MongoDB connection string
- `SESSION_SECRET` (required) — session signing secret
- `CLIENT_URL` — allowed frontend origin(s), comma-separated (e.g., `http://localhost:3000` or `https://nearmart-frontend-seven.vercel.app`)
- `CLIENT_URLS` (optional) — additional allowed comma-separated origins
- `ALLOW_VERCEL_PREVIEWS` (`true`/`false`, default `false`) — allows Vercel preview origins strictly matching this project pattern
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` (optional) — only if online Razorpay payments are re-enabled

## Health Check
- `GET /health` returns HTTP `200` when MongoDB is connected (`503` when disconnected).

## Deployment (Render)
- Build Command: `npm ci`
- Start Command: `npm start`
- Health Check Path: `/health`
- Set `NODE_ENV=production`, `MONGO_URI`, `SESSION_SECRET`, and `CLIENT_URL` in Render dashboard.
- Note: Render free tier sleeps after inactivity (cold-start delay) and uses an ephemeral filesystem (newly uploaded images in `uploads/` do not persist across redeploys/restarts).
