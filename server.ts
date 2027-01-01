import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Server-side Gemini client — never exposed to browser bundle
const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const app = express();
app.set('trust proxy', 1);

// Security headers (CSP tuned for Vite dev/preview & Google Fonts & camera preview)
app.use(
  helmet({
    contentSecurityPolicy: isProd
      ? {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
            fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
            imgSrc: ["'self'", 'data:', 'blob:', 'https://images.openfoodfacts.org'],
            connectSrc: ["'self'", 'https://world.openfoodfacts.org'],
            mediaSrc: ["'self'", 'blob:'],
            workerSrc: ["'self'", 'blob:'],
            objectSrc: ["'none'"],
            frameAncestors: ["'self'"],
          },
        }
      : false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    frameguard: false, // allow AI Studio iframe preview
  })
);

// Rate limiting on API routes
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 45,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again in a minute.' },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI analysis rate limit reached. Please wait briefly before retrying.' },
});

app.use('/api', apiLimiter);
app.use(express.json({ limit: '8mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(ai),
    timestamp: new Date().toISOString(),
  });
});

// Barcode lookup proxy (Open Food Facts) — strictly digits only to prevent SSRF/injection
const barcodeSchema = z.string().regex(/^\d{8,14}$/, 'Barcode must be 8 to 14 digits.');

app.get('/api/barcode/:code', async (req: Request, res: Response) => {
  const parsed = barcodeSchema.safeParse(req.params.code);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid barcode format.' });
    return;
  }
  const code = parsed.data;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`,
      {
        headers: { 'User-Agent': 'HealthTrackerPWA/1.0 (https://healthtracker.local)' },
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);

    if (!response.ok) {
      res.status(response.status === 404 ? 404 : 502).json({
        error: response.status === 404 ? 'Product not found in Open Food Facts.' : 'Unable to reach product database.',
      });
      return;
    }

    const payload = (await response.json()) as {
      status?: number;
      product?: {
        product_name?: string;
        brands?: string;
        serving_quantity?: number | string;
        nutriments?: Record<string, number | string | undefined>;
      };
    };

    if (payload.status !== 1 || !payload.product) {
      res.status(404).json({ error: 'Product not found in Open Food Facts. You can add it manually.' });
      return;
    }

    const p = payload.product;
    const n = p.nutriments ?? {};
    const num = (v: unknown) => {
      const parsedVal = Number(v);
      return Number.isFinite(parsedVal) && parsedVal >= 0 ? Math.round(parsedVal * 10) / 10 : 0;
    };

    const servingQty = Number(p.serving_quantity);
    const servingWeightGrams = Number.isFinite(servingQty) && servingQty > 0 ? Math.round(servingQty) : 100;

    res.json({
      barcode: code,
      name: String(p.product_name || 'Packaged Food').slice(0, 120),
      brand: p.brands ? String(p.brands).slice(0, 80) : undefined,
      servingWeightGrams,
      caloriesPer100g: Math.round(num(n['energy-kcal_100g'] ?? n['energy-kcal'])),
      proteinPer100g: num(n['proteins_100g']),
      carbsPer100g: num(n['carbohydrates_100g']),
      fatPer100g: num(n['fat_100g']),
      fiberPer100g: num(n['fiber_100g']),
      sugarPer100g: num(n['sugars_100g']),
      micronutrientsPer100g: {
        sodium: Math.round(num(n['sodium_100g']) * 1000),
      },
      dataSource: 'Open Food Facts',
      verificationStatus: 'open_food_facts',
    });
  } catch (err) {
    clearTimeout(timeout);
    console.error('Barcode proxy error:', err instanceof Error ? err.message : 'unknown');
    res.status(502).json({
      error: 'Product lookup failed (network timeout or offline). Please use manual search.',
    });
  }
});

// Food photo calorie estimation via Gemini Interactions API
const photoSchema = z.object({
  imageBase64: z.string().min(20).max(7_000_000),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  notes: z.string().max(240).optional(),
  consentGranted: z.literal(true),
});

app.post('/api/food/estimate-photo', aiLimiter, async (req: Request, res: Response) => {
  const parsed = photoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please grant photo analysis consent and provide a valid JPEG, PNG, or WebP image.',
    });
    return;
  }
  if (!ai) {
    res.status(503).json({
      error: 'Photo analysis service is not configured on this server. Add GEMINI_API_KEY in Settings > Secrets, or log your meal manually.',
    });
    return;
  }

  try {
    const cleanBase64 = parsed.data.imageBase64.replace(/^data:image\/[a-zA-Z]+;base64,/, '');
    const prompt = [
      'Identify the visible foods in this meal photo (including Indian dishes, accompaniments, oils/ghee if apparent, or international dishes).',
      'Estimate portion weight in grams and approximate calories, protein, carbs, fat, fiber, and sugar per visible item.',
      'Be conservative and honest about uncertainty. Mark confidence as low, medium, or high.',
      parsed.data.notes ? `User context note: ${parsed.data.notes}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a careful nutrition estimation assistant. Return ONLY valid JSON matching the requested schema. Never claim laboratory precision; values are visual estimates only.',
      input: [
        {
          type: 'image',
          mime_type: parsed.data.mimeType,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: prompt,
        },
      ],
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  estimatedGrams: { type: 'number' },
                  calories: { type: 'number' },
                  protein: { type: 'number' },
                  carbs: { type: 'number' },
                  fat: { type: 'number' },
                  fiber: { type: 'number' },
                  sugar: { type: 'number' },
                  confidence: { type: 'string', enum: ['low', 'medium', 'high'] },
                  notes: { type: 'string' },
                },
                required: ['name', 'estimatedGrams', 'calories', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'confidence'],
              },
            },
            disclaimer: { type: 'string' },
          },
          required: ['items', 'disclaimer'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '';
    if (!rawText) {
      res.status(502).json({ error: 'The model returned an empty analysis. Please try a clearer photo.' });
      return;
    }

    const result = JSON.parse(rawText) as { items?: unknown[]; disclaimer?: string };
    res.json({
      isEstimate: true,
      items: Array.isArray(result.items) ? result.items : [],
      disclaimer:
        result.disclaimer ||
        'These are visual AI estimates, not laboratory-accurate measurements. Please verify food names and portion sizes before saving.',
    });
  } catch (err) {
    console.error('Gemini photo estimation error:', err instanceof Error ? err.message : 'unknown');
    res.status(502).json({
      error: 'Unable to analyze this food photo right now. Check that GEMINI_API_KEY is valid in Settings > Secrets, or log manually.',
    });
  }
});

// Optional consent-gated AI Fitness Coach insight
const coachSchema = z.object({
  consentGranted: z.literal(true),
  language: z.enum(['en', 'te', 'hi']).default('en'),
  summary: z.object({
    goal: z.string().max(60),
    avgCalories: z.number().min(0).max(15000),
    calorieTarget: z.number().min(800).max(10000),
    avgProtein: z.number().min(0).max(500),
    proteinTarget: z.number().min(20).max(400),
    avgWaterMl: z.number().min(0).max(15000),
    waterTargetMl: z.number().min(500).max(10000),
    avgSteps: z.number().min(0).max(100000),
    stepGoal: z.number().min(500).max(50000),
    exerciseSessionsWeek: z.number().min(0).max(50),
    weightTrendPerWeekKg: z.number().min(-10).max(10),
  }),
});

app.post('/api/coach/insights', aiLimiter, async (req: Request, res: Response) => {
  const parsed = coachSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Explicit AI coach consent and valid summary metrics are required.' });
    return;
  }
  if (!ai) {
    res.status(503).json({
      error: 'AI coach is not configured on this server. Your local rule-based coach remains fully available.',
    });
    return;
  }

  const langMap = { en: 'English', te: 'Telugu', hi: 'Hindi' };
  const s = parsed.data.summary;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a supportive, evidence-based fitness habit coach. Never give medical diagnoses, prescribe extreme calorie deficits, or shame users. Respond concisely in the requested language.',
      input: `Language: ${langMap[parsed.data.language]}. Based only on this 7-day anonymized summary (no name/email): Goal=${s.goal}, AvgCalories=${s.avgCalories}/${s.calorieTarget} kcal, AvgProtein=${s.avgProtein}/${s.proteinTarget}g, AvgWater=${s.avgWaterMl}/${s.waterTargetMl}ml, AvgSteps=${s.avgSteps}/${s.stepGoal}, Workouts=${s.exerciseSessionsWeek}, WeeklyWeightChange=${s.weightTrendPerWeekKg}kg. Give 3 practical, friendly bullet suggestions.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            tips: { type: 'array', items: { type: 'string' } },
          },
          required: ['headline', 'tips'],
        },
      },
    });

    const data = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json({
      headline: String(data.headline || 'Personalized weekly guidance'),
      tips: Array.isArray(data.tips) ? data.tips.slice(0, 4).map(String) : [],
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Gemini coach error:', err instanceof Error ? err.message : 'unknown');
    res.status(502).json({
      error: 'Could not generate AI coaching insight right now. Please try again later.',
    });
  }
});

// Unknown API routes return JSON 404
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const enableHmr = process.env.ENABLE_HMR === 'true' && process.env.DISABLE_HMR !== 'true';
    if (!enableHmr) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) style.parentNode.removeChild(style);
  sheetsMap.delete(id);
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: enableHmr,
        ws: enableHmr ? undefined : false,
        watch: enableHmr ? {} : null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname);
    const indexHtml = fs.existsSync(path.join(distPath, 'index.html'))
      ? path.join(distPath, 'index.html')
      : path.resolve(__dirname, 'dist', 'index.html');
    const staticRoot = path.dirname(indexHtml);
    app.use(express.static(staticRoot));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(indexHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Health Tracker server running on http://localhost:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
