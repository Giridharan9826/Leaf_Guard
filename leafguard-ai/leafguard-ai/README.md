# LeafGuard AI — 3D AI Plant Disease Detection

A premium, futuristic plant-leaf disease detection web app.

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Framer Motion, Three.js via React Three Fiber
- **Backend:** Next.js Route Handler `POST /api/analyze-leaf` → Google Gemini (image understanding, structured JSON output)
- **Extras:** disease library with search/filter, browser-side analysis history, PDF reports (jsPDF), FAQ, About, Contact

## 1. Requirements

- Node.js 18.18+ (Node 20 LTS recommended)
- A Google Gemini API key (free tier available)

## 2. Install

```bash
npm install
cp .env.example .env.local      # Windows: copy .env.example .env.local
```

## 3. API setup (Gemini)

1. Open https://aistudio.google.com/apikey and create an API key.
2. Put it in `.env.local`:
   ```env
   GEMINI_API_KEY=your_real_key
   GEMINI_MODEL=gemini-2.5-flash        # optional
   RATE_LIMIT_PER_MINUTE=8              # optional
   NEXT_PUBLIC_CONTACT_EMAIL=you@yourdomain.com
   ```
3. Never commit `.env.local` (already in `.gitignore`). The key is only read on the server in
   `app/api/analyze-leaf/route.ts` and is never sent to the browser.

## 4. Run

```bash
npm run dev        # http://localhost:3000
npm run typecheck  # optional TypeScript check
npm run build && npm start   # production
```

## 5. How the analysis works

1. The browser validates type/size (JPG, JPEG, PNG, WEBP, ≤ 8 MB), shows a preview, and downsizes very large photos (max 1600 px) before upload.
2. `POST /api/analyze-leaf` (multipart, field `image`) re-validates size, MIME type **and file signature**, applies a per-IP rate limit, and calls Gemini with a JSON response schema.
3. The server normalises the output. If the picture is not a plant leaf or can't be assessed reliably, the API returns `identifiable: false` and the UI says so instead of showing a diagnosis. There are no mock results anywhere.

Response shape:

```json
{ "ok": true, "result": {
  "isPlantLeaf": true, "identifiable": true, "plantName": "Tomato",
  "diseaseName": "Early Blight", "status": "infected", "confidence": 86,
  "severity": "moderate", "severityScore": 45, "description": "...",
  "symptoms": [], "causes": [], "treatment": [], "prevention": [], "notes": "" } }
```
Errors: `{ "ok": false, "error": "human readable message" }` with status 400/413/415/422/429/500/502/504.

## 6. Deployment

### Vercel (easiest)
1. Push to GitHub and import the repo in Vercel.
2. Add `GEMINI_API_KEY` (and optional vars) under Project → Settings → Environment Variables.
3. Deploy. Vercel limits request bodies to ~4.5 MB; the app handles this by compressing large photos in the browser before upload.

### Any Node host / VPS / Docker
```bash
npm ci && npm run build
GEMINI_API_KEY=... npm start        # listens on port 3000 (set PORT to change)
```
Put it behind HTTPS (Nginx, Caddy, a cloud load balancer). Allow request bodies of at least 2 MB.

### Production notes
- The rate limiter is in-memory per instance. On multi-instance deployments use a shared store (Upstash Redis, etc.).
- Analysis history is stored in `localStorage` (last 30 scans) and never leaves the browser.
- Rotate your API key immediately if it is ever exposed.

## 7. Project structure

```
app/
  api/analyze-leaf/route.ts   Secure Gemini endpoint
  layout.tsx, page.tsx, globals.css
components/
  three/  Leaf.tsx (procedural veined leaf), HeroScene.tsx (plant, particles, scroll/mouse), ScanScene.tsx (loading)
  Hero, Analyzer, LoadingOverlay, ResultsDashboard, SeverityMeter, Library, History, Technology, About, FAQ, Contact, Navbar, Footer, Modal
lib/
  diseases.ts  validate.ts  image.ts  history.ts  pdf.ts  types.ts
```

## 8. Performance & customisation

- 3D scene pauses when scrolled out of view, caps DPR at 1.75, uses fewer particles on mobile, and falls back gracefully if WebGL is unavailable.
- Rename the brand by searching for "LeafGuard". Colours live in `tailwind.config.ts` (`forest`, `emerald`).
- Add diseases to `lib/diseases.ts`.

## 9. Troubleshooting

| Problem | Fix |
| --- | --- |
| "AI service is not configured" | Set `GEMINI_API_KEY` in `.env.local` and restart the dev server |
| "model … was not found" | Set `GEMINI_MODEL` to a current Gemini model that supports image input |
| 429 errors | Free-tier quota or rate limit reached; wait or raise limits |
| Black/empty 3D area | Browser has WebGL disabled; the rest of the site still works |
| Contact form says email not configured | Set `NEXT_PUBLIC_CONTACT_EMAIL` and rebuild |

> AI output is informational and not a substitute for professional agronomic advice.
