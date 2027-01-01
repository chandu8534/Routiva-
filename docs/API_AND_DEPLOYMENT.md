# API Endpoints & Deployment Guide

## Server Endpoints (`/api/*`)

| Method | Path | Purpose | Rate Limit |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Server & AI availability check | 45/min |
| `GET` | `/api/barcode/:code` | Open Food Facts proxy (`^\d{8,14}$` validated) | 45/min |
| `POST` | `/api/food/estimate-photo` | Consent-gated Gemini photo estimation (`store: false`) | 12/min |
| `POST` | `/api/coach/insights` | Consent-gated anonymized 7-day AI coach summary | 12/min |

## Environment Variables

Copy `.env.example` to `.env`:
- `GEMINI_API_KEY` — Server-only key for photo estimation & optional AI coach. Never prefix with `VITE_`.
- `PORT` — HTTP port (default `3000`).
- Optional: `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (only for optional self-hosted encrypted cloud backup).

## Features Requiring Native Bridges or External Paid Services

1. **Google Health Connect & Apple Health**: Require a native mobile wrapper (e.g., Capacitor or native Kotlin/Swift apps). Standard web PWAs cannot directly read OS health stores.
2. **Background Continuous Step Counting**: Browsers do not permit continuous background pedometer polling. Manual step entry is provided without fabricating sensor data.
3. **Email Reminders & Scheduled Web Push**: Require an external SMTP/email provider (e.g., Resend, Postmark) and a scheduled worker (e.g., Cloudflare Cron Triggers / queue) with VAPID keys.
4. **Production-Scale AI Photo Analysis**: API usage scales with active users and incurs per-request provider costs when exceeding free quotas.
