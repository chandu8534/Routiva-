# HEALTH TRACKER

**Your Health. Your Progress. Your Journey.**

A privacy-first, offline-capable health, nutrition, activity, and body transformation tracking Progressive Web App (PWA). All personal records are stored locally in IndexedDB via Dexie — no account is required.

## Key Capabilities

- **Guided Onboarding & Safe Targets**: Mifflin-St Jeor BMR, TDEE, BMI, healthy weight range, and safe minimum calorie floors.
- **Food & Nutrition Engine**: Curated Indian & international reference foods (IFCT 2017 / USDA FoodData Central approximations), cooking oil & ghee tracking, proportional scaling in grams or common servings, favourites, custom foods, multi-ingredient recipes with cooked yield adjustment, and Copy Previous Day.
- **Food Photo Estimation & Barcode Lookup**: Server-proxied consent-gated Gemini photo estimation (`gemini-helium`, stateless `store: false`, always requiring user confirmation) and Open Food Facts barcode proxy with camera scanner (`html5-qrcode`) and manual fallback.
- **Daily Activity, Water & Steps**: Water quick-add (250/500/1000 ml), dedicated step counter with honest manual logging (no fabricated sensors), and MET-based exercise tracking kept separate from food calories.
- **Body Transformation & Prediction Engine**: Daily weight logs, BMI, body measurements (waist, chest, arm, thigh, hip, body fat %, custom), trend charts, and non-guaranteed transformation projection windows.
- **Analytics, Rule-Based Coach & Milestones**: Weekly/monthly comparisons, transparent non-clinical Daily Tracking Score, local rule-based coach + optional consent-gated AI perspective, streak recovery (2+ days, non-shaming), achievements, and localized festival calendar.
- **Languages & Accessibility**: English, Telugu (తెలుగు), and Hindi (हिन्दी), light/dark/system themes, 5 accent palettes, adjustable font size.
- **Privacy & Security**: Client-side **AES-256-GCM + PBKDF2-SHA256** encrypted backup export/restore, JSON/CSV/PDF reports, Helmet security headers, rate limiting, strict input validation, and CSV formula sanitization.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run start
```

## Documentation

- `docs/supabase_schema.sql` — Optional PostgreSQL/Supabase encrypted cloud backup schema with Row Level Security (RLS).
- `docs/API_AND_DEPLOYMENT.md` — API routes, environment variables, native bridge requirements, and deployment notes.
- `docs/PRIVACY_AND_TERMS.md` — Privacy policy draft, terms, medical disclaimer, and security reporting process.
