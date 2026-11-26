import { NextRequest, NextResponse } from "next/server";
import { ALLOWED_MIME, MAX_FILE_BYTES } from "@/lib/validate";
import type { AnalysisResult, LeafStatus, Severity } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

/* ------------------------------ rate limiting ------------------------------ */
// Simple in-memory limiter (per server instance). For multi-instance deployments use Redis/Upstash.
const hits = new Map<string, { count: number; reset: number }>();
function rateLimited(ip: string): boolean {
  const limit = Math.max(1, Number(process.env.RATE_LIMIT_PER_MINUTE) || 8);
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + 60_000 });
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

/* ------------------------------ image checks ------------------------------- */
function detectMime(b: Uint8Array): string | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (
    b.length > 12 &&
    String.fromCharCode(b[0], b[1], b[2], b[3]) === "RIFF" &&
    String.fromCharCode(b[8], b[9], b[10], b[11]) === "WEBP"
  )
    return "image/webp";
  return null;
}

/* --------------------------------- prompt ---------------------------------- */
const SYSTEM_PROMPT = `You are an expert plant pathologist and agronomist analysing a single photo of a plant leaf.

Rules:
- First decide whether the image really shows a plant leaf (or leaves) clearly enough to assess. If it is not a plant leaf (e.g. a person, an animal, an object, a screenshot), set isPlantLeaf=false and identifiable=false.
- If it is a leaf but the photo is too blurry, dark, distant or ambiguous to judge reliably, set identifiable=false and explain why in "notes". NEVER invent a diagnosis.
- Only report a disease when the visible evidence supports it. If the leaf appears healthy, set status="healthy", diseaseName="None detected (healthy leaf)", severity="none" and severityScore=0.
- If symptoms are visible but several causes are plausible, name the most likely one, lower your confidence, and mention alternatives in "notes". Nutrient deficiency, pest damage and environmental stress are valid findings too.
- "confidence" is an integer 0-100 reflecting how certain you are about the diagnosis, calibrated honestly: use below 60 when unsure.
- "severity" is one of none, low, moderate, high, severe, unknown; "severityScore" is an integer 0-100 consistent with it (none=0, low 1-25, moderate 26-50, high 51-75, severe 76-100).
- plantName should be the most likely plant species/common name, or "Unknown" if you cannot tell.
- Give practical, concise, safe advice. Prefer cultural and organic measures first; when mentioning chemical products, refer to product classes and tell the user to follow the label and local regulations. 3-6 items per list.
- Write for a gardener or farmer in plain English. Respond only with JSON matching the schema.`;

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    isPlantLeaf: { type: "BOOLEAN" },
    identifiable: { type: "BOOLEAN" },
    plantName: { type: "STRING" },
    diseaseName: { type: "STRING" },
    status: { type: "STRING", enum: ["healthy", "infected", "unknown"] },
    confidence: { type: "INTEGER" },
    severity: { type: "STRING", enum: ["none", "low", "moderate", "high", "severe", "unknown"] },
    severityScore: { type: "INTEGER" },
    description: { type: "STRING" },
    symptoms: { type: "ARRAY", items: { type: "STRING" } },
    causes: { type: "ARRAY", items: { type: "STRING" } },
    treatment: { type: "ARRAY", items: { type: "STRING" } },
    prevention: { type: "ARRAY", items: { type: "STRING" } },
    notes: { type: "STRING" },
  },
  required: [
    "isPlantLeaf",
    "identifiable",
    "plantName",
    "diseaseName",
    "status",
    "confidence",
    "severity",
    "severityScore",
    "description",
    "symptoms",
    "causes",
    "treatment",
    "prevention",
    "notes",
  ],
};

/* ------------------------------ normalisation ------------------------------ */
const clamp = (n: unknown, lo: number, hi: number) => {
  const v = typeof n === "number" && Number.isFinite(n) ? n : lo;
  return Math.min(hi, Math.max(lo, Math.round(v)));
};
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v.trim().slice(0, 1200) : fallback);
const list = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim().length > 0).map((x) => x.trim().slice(0, 500)).slice(0, 8) : [];

function normalise(raw: Record<string, unknown>): AnalysisResult {
  const isPlantLeaf = raw.isPlantLeaf === true;
  let identifiable = isPlantLeaf && raw.identifiable === true;
  let status = (["healthy", "infected", "unknown"].includes(raw.status as string) ? raw.status : "unknown") as LeafStatus;
  let severity = (["none", "low", "moderate", "high", "severe", "unknown"].includes(raw.severity as string)
    ? raw.severity
    : "unknown") as Severity;
  let severityScore = clamp(raw.severityScore, 0, 100);
  const confidence = clamp(raw.confidence, 0, 100);

  if (!identifiable) {
    status = "unknown";
    severity = "unknown";
    severityScore = 0;
  } else if (status === "healthy") {
    severity = "none";
    severityScore = 0;
  } else if (status === "unknown") {
    identifiable = false;
  }

  return {
    isPlantLeaf,
    identifiable,
    plantName: str(raw.plantName, "Unknown") || "Unknown",
    diseaseName: identifiable ? str(raw.diseaseName, "Unspecified") : "Could not be determined",
    status,
    confidence: identifiable ? confidence : 0,
    severity,
    severityScore,
    description: str(raw.description),
    symptoms: list(raw.symptoms),
    causes: list(raw.causes),
    treatment: list(raw.treatment),
    prevention: list(raw.prevention),
    notes: str(raw.notes),
  };
}

/* --------------------------------- helpers --------------------------------- */
const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

async function callGemini(apiKey: string, model: string, mimeType: string, base64: string, signal: AbortSignal) {
  const body = {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [
      {
        role: "user",
        parts: [
          { text: "Analyse this plant leaf photo and return the JSON assessment." },
          { inlineData: { mimeType, data: base64 } },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
      maxOutputTokens: 8192,
    },
  };
  return fetch(`${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify(body),
    signal,
  });
}

/* ---------------------------------- route ---------------------------------- */
export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    console.error("[analyze-leaf] GEMINI_API_KEY is not configured");
    return fail(500, "The AI service is not configured on the server. The site owner needs to set GEMINI_API_KEY.");
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  if (rateLimited(ip)) return fail(429, "Too many requests. Please wait a minute and try again.");

  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > MAX_FILE_BYTES + 512 * 1024) return fail(413, "Image is too large. The maximum size is 8 MB.");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, "Invalid request. Please upload an image using the form.");
  }

  const file = form.get("image");
  if (!(file instanceof File)) return fail(400, "No image was received. Please choose a leaf photo.");
  if (file.size === 0) return fail(400, "The uploaded file is empty.");
  if (file.size > MAX_FILE_BYTES) return fail(413, "Image is too large. The maximum size is 8 MB.");
  if (!(ALLOWED_MIME as readonly string[]).includes(file.type)) {
    return fail(415, "Unsupported image type. Please upload a JPG, JPEG, PNG or WEBP image.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const realMime = detectMime(buffer);
  if (!realMime) return fail(415, "The file content is not a valid JPG, PNG or WEBP image.");

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const base64 = buffer.toString("base64");

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 50_000);
  try {
    let res = await callGemini(apiKey, model, realMime, base64, ctrl.signal);
    if (res.status === 503 || res.status === 500) {
      await new Promise((r) => setTimeout(r, 1200));
      res = await callGemini(apiKey, model, realMime, base64, ctrl.signal);
    }

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error(`[analyze-leaf] Gemini error ${res.status}:`, detail.slice(0, 500));
      if (res.status === 429) return fail(429, "The AI service is busy or its quota was reached. Please try again shortly.");
      if (res.status === 400 && /API key/i.test(detail)) return fail(500, "The AI service rejected the server's API key. The site owner should check GEMINI_API_KEY.");
      if (res.status === 401 || res.status === 403) return fail(500, "The AI service denied access. The site owner should check the API key and its permissions.");
      if (res.status === 404) return fail(500, `The configured model "${model}" was not found. Check GEMINI_MODEL.`);
      return fail(502, "The AI service returned an error. Please try again.");
    }

    const data = await res.json();
    if (data?.promptFeedback?.blockReason) {
      return fail(422, "The AI service could not process this image. Please try a different photo.");
    }
    const text: string | undefined = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("");
    if (!text) return fail(502, "The AI service returned an empty response. Please try again.");

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    } catch {
      console.error("[analyze-leaf] Unparseable AI output:", text.slice(0, 300));
      return fail(502, "The AI response could not be understood. Please try again.");
    }

    return NextResponse.json({ ok: true, result: normalise(parsed), model });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return fail(504, "The analysis took too long. Please try again with a smaller or clearer photo.");
    }
    console.error("[analyze-leaf] Unexpected error:", err);
    return fail(500, "Something went wrong while analysing the image.");
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  return NextResponse.json({ ok: false, error: "Use POST with multipart form data (field: image)." }, { status: 405 });
}
