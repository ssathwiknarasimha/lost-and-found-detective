import fs from 'fs';
import path from 'path';
import { env, getActiveAIMode } from '../config/env.js';
import { UPLOADS_DIR } from '../db/sampleAssets.js';

export interface ImageAnalysisResult {
  primary_object: string;
  predicted_category: string;
  detected_colours: string[];
  detected_brand: string | null;
  visual_features: string[];
  structured_description: string;
  embedding_vector: number[];
  analysis_mode: string;
  confidence: number;
}

const KNOWN_BRANDS = ['boat', 'apple', 'samsung', 'casio', 'wildcraft', 'hydro flask', 'milton', 'titan', 'woodland', 'jbl', 'sony', 'nike', 'puma', 'dell', 'hp', 'lenovo'];
const KNOWN_COLOURS = ['black', 'white', 'blue', 'navy', 'red', 'brown', 'silver', 'gold', 'green', 'grey', 'gray', 'purple', 'pink', 'yellow', 'orange'];

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'Electronics': ['headphone', 'earphone', 'airpod', 'phone', 'smartphone', 'laptop', 'charger', 'calculator', 'watch', 'tablet', 'usb', 'earbud'],
  'Identity Cards': ['id card', 'identity', 'student card', 'passport', 'license', 'badge', 'lanyard'],
  'Wallets and Money': ['wallet', 'purse', 'cash', 'cardholder'],
  'Books and Stationery': ['book', 'textbook', 'notebook', 'pen', 'pencil', 'diary', 'folder'],
  'Bags': ['bag', 'backpack', 'rucksack', 'tote', 'satchel', 'duffel'],
  'Clothing': ['jacket', 'hoodie', 'shirt', 'cap', 'hat', 'scarf', 'sweater'],
  'Watches and Accessories': ['watch', 'sunglasses', 'glasses', 'spectacles', 'belt'],
  'Keys': ['key', 'keyring', 'keychain', 'carabiner'],
  'Jewellery': ['ring', 'chain', 'bracelet', 'necklace', 'earring'],
};

/**
 * Generates a deterministic 16-dim visual/semantic feature vector from image bytes + metadata
 * so visual similarity comparisons work even in local-heuristic mode.
 */
function computeLocalEmbedding(imagePath: string | null, contextText: string): number[] {
  const vec = new Array<number>(16).fill(0);
  if (imagePath && fs.existsSync(imagePath)) {
    try {
      const buf = fs.readFileSync(imagePath);
      const step = Math.max(1, Math.floor(buf.length / 256));
      for (let i = 0; i < buf.length; i += step) {
        vec[buf[i] % 16] += 1;
      }
    } catch {
      // fallback to text hash
    }
  }
  const lower = contextText.toLowerCase();
  for (let i = 0; i < lower.length; i++) {
    vec[(lower.charCodeAt(i) + i) % 16] += 0.5;
  }
  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vec.map((v) => Number((v / norm).toFixed(4)));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (!normA || !normB) return 0;
  return Math.max(0, Math.min(1, dot / (Math.sqrt(normA) * Math.sqrt(normB))));
}

function resolveLocalUploadPath(imageUrl: string): string | null {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('/uploads/')) {
    const rel = imageUrl.replace('/uploads/', '');
    return path.join(UPLOADS_DIR, rel);
  }
  return null;
}

/**
 * AGENT 1: IMAGE DETECTIVE
 * Uses Gemini Vision or OpenAI Vision when configured; otherwise runs transparent local-heuristic analysis.
 */
export async function runImageDetective(params: {
  imageUrl?: string;
  itemName: string;
  category: string;
  description: string;
  brand?: string;
  colour?: string;
  features?: string;
}): Promise<ImageAnalysisResult> {
  const localPath = params.imageUrl ? resolveLocalUploadPath(params.imageUrl) : null;
  const combined = `${params.itemName} ${params.category} ${params.description} ${params.brand || ''} ${params.colour || ''} ${params.features || ''}`.toLowerCase();

  // Attempt live Gemini Vision if configured and image is raster (JPEG/PNG/WebP)
  if (env.geminiApiKey && localPath && fs.existsSync(localPath) && !localPath.endsWith('.svg')) {
    try {
      const mime = localPath.endsWith('.png') ? 'image/png' : localPath.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
      const base64 = fs.readFileSync(localPath).toString('base64');
      const prompt = `Analyse this lost/found item image. Return ONLY valid JSON with keys: primary_object (string), predicted_category (one of Electronics, Identity Cards, Wallets and Money, Books and Stationery, Bags, Clothing, Watches and Accessories, Keys, Jewellery, Other), detected_colours (string[]), detected_brand (string|null), visual_features (string[]), structured_description (string), confidence (number 0..1).`;

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent?key=${env.geminiApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: base64 } }] }],
          }),
        }
      );
      if (resp.ok) {
        const data = (await resp.json()) as any;
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          return {
            primary_object: parsed.primary_object || params.itemName,
            predicted_category: parsed.predicted_category || params.category,
            detected_colours: Array.isArray(parsed.detected_colours) ? parsed.detected_colours : [params.colour || 'Unknown'],
            detected_brand: parsed.detected_brand || params.brand || null,
            visual_features: Array.isArray(parsed.visual_features) ? parsed.visual_features : [],
            structured_description: parsed.structured_description || params.description,
            embedding_vector: computeLocalEmbedding(localPath, `${parsed.primary_object} ${parsed.structured_description}`),
            analysis_mode: getActiveAIMode(),
            confidence: Number(parsed.confidence || 0.9),
          };
        }
      }
    } catch {
      // Gracefully fall back to local heuristic
    }
  }

  // Local-Heuristic Visual & Metadata Analysis (transparently labeled)
  const detectedColours = KNOWN_COLOURS.filter((c) => combined.includes(c));
  if (params.colour && !detectedColours.includes(params.colour.toLowerCase())) {
    detectedColours.unshift(params.colour);
  }
  const detectedBrand =
    params.brand || KNOWN_BRANDS.find((b) => combined.includes(b)) || null;

  let predictedCategory = params.category || 'Other';
  for (const [cat, kws] of Object.entries(CATEGORY_KEYWORDS)) {
    if (kws.some((kw) => combined.includes(kw))) {
      predictedCategory = cat;
      break;
    }
  }

  const features: string[] = [];
  if (params.features) features.push(params.features);
  if (combined.includes('scratch')) features.push('Visible surface scratch');
  if (combined.includes('sticker')) features.push('Sticker or decal present');
  if (combined.includes('crack')) features.push('Crack or impact mark');
  if (combined.includes('zipper')) features.push('Distinctive zipper detail');
  if (combined.includes('lanyard')) features.push('Attached lanyard/strap');
  if (features.length === 0) features.push('Standard campus item geometry');

  const embedding = computeLocalEmbedding(localPath, combined);

  return {
    primary_object: params.itemName || predictedCategory,
    predicted_category: predictedCategory,
    detected_colours: detectedColours.length ? detectedColours : ['Unspecified'],
    detected_brand: detectedBrand,
    visual_features: features,
    structured_description: `${detectedColours.join(', ') || 'Unspecified colour'} ${detectedBrand ? detectedBrand + ' ' : ''}${params.itemName} (${predictedCategory}). Key visual cues: ${features.join('; ')}.`,
    embedding_vector: embedding,
    analysis_mode: 'local-heuristic',
    confidence: localPath ? 0.87 : 0.78,
  };
}

export function compareImageAnalyses(
  lost: {
    primary_object?: string;
    predicted_category?: string;
    detected_colours?: string[];
    detected_brand?: string | null;
    visual_features?: string[];
    embedding_vector?: number[];
  },
  found: {
    primary_object?: string;
    predicted_category?: string;
    detected_colours?: string[];
    detected_brand?: string | null;
    visual_features?: string[];
    embedding_vector?: number[];
  }
): { score: number; notes: string[] } {
  let score = 40;
  const notes: string[] = [];

  if (lost.predicted_category && found.predicted_category && lost.predicted_category === found.predicted_category) {
    score += 22;
    notes.push(`Category match (${lost.predicted_category})`);
  } else {
    score -= 15;
  }

  const lostCols = new Set((lost.detected_colours || []).map((c) => c.toLowerCase()));
  const foundCols = (found.detected_colours || []).map((c) => c.toLowerCase());
  const sharedCols = foundCols.filter((c) => lostCols.has(c));
  if (sharedCols.length > 0) {
    score += 18;
    notes.push(`Visual colour alignment (${sharedCols.join(', ')})`);
  } else if (lostCols.size && foundCols.length) {
    score -= 10;
  }

  if (lost.detected_brand && found.detected_brand) {
    if (lost.detected_brand.toLowerCase() === found.detected_brand.toLowerCase()) {
      score += 15;
      notes.push(`Brand detected in both (${lost.detected_brand})`);
    } else {
      score -= 18;
      notes.push(`Visual brand conflict (${lost.detected_brand} vs ${found.detected_brand})`);
    }
  }

  if (lost.embedding_vector?.length && found.embedding_vector?.length) {
    const embSim = cosineSimilarity(lost.embedding_vector, found.embedding_vector);
    score = score * 0.75 + embSim * 100 * 0.25;
  }

  return {
    score: Math.round(Math.max(5, Math.min(99, score)) * 10) / 10,
    notes,
  };
}
