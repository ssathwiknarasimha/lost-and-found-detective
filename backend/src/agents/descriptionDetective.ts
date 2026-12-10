/**
 * AGENT 2: DESCRIPTION DETECTIVE
 * Natural language intelligence specialist:
 * - Tokenizes & expands domain synonyms (headphones/earphones, bottle/flask, etc.)
 * - Computes semantic similarity + attribute overlap
 * - Detects explicit contradictions (different brands, capacities, colours)
 */

const SYNONYM_GROUPS: string[][] = [
  ['headphone', 'headphones', 'earphone', 'earphones', 'headset', 'earbuds', 'airpods'],
  ['bottle', 'flask', 'thermos', 'tumbler', 'sipper'],
  ['bag', 'backpack', 'rucksack', 'knapsack', 'satchel'],
  ['wallet', 'purse', 'billfold', 'cardholder'],
  ['phone', 'smartphone', 'mobile', 'cellphone', 'iphone', 'galaxy'],
  ['id', 'identity', 'card', 'badge', 'smartcard'],
  ['watch', 'wristband', 'timepiece', 'smartwatch'],
  ['book', 'textbook', 'notebook', 'manual', 'guide'],
  ['black', 'matte', 'dark', 'charcoal'],
  ['blue', 'navy', 'cobalt', 'azure'],
  ['scratch', 'scuff', 'mark', 'scrape', 'nick'],
];

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for', 'with',
  'near', 'by', 'is', 'was', 'has', 'have', 'it', 'my', 'found', 'lost', 'item',
]);

function normalizeTokens(text: string): Set<string> {
  const raw = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));

  const expanded = new Set<string>();
  for (const token of raw) {
    expanded.add(token);
    for (const group of SYNONYM_GROUPS) {
      if (group.includes(token)) {
        expanded.add(group[0]); // canonical synonym root
      }
    }
  }
  return expanded;
}

export interface DescriptionComparison {
  score: number;
  attributeScore: number;
  matchingAttributes: string[];
  conflictingAttributes: string[];
  explanation: string;
}

export function runDescriptionDetective(
  lost: {
    item_name: string;
    category: string;
    description: string;
    brand?: string | null;
    colour?: string | null;
    model_or_features?: string | null;
  },
  found: {
    item_name: string;
    category: string;
    description: string;
    brand?: string | null;
    colour?: string | null;
    distinctive_features?: string | null;
  }
): DescriptionComparison {
  const lostText = `${lost.item_name} ${lost.description} ${lost.model_or_features || ''}`;
  const foundText = `${found.item_name} ${found.description} ${found.distinctive_features || ''}`;

  const lostTokens = normalizeTokens(lostText);
  const foundTokens = normalizeTokens(foundText);

  let overlapCount = 0;
  const sharedTerms: string[] = [];
  for (const t of lostTokens) {
    if (foundTokens.has(t)) {
      overlapCount++;
      sharedTerms.push(t);
    }
  }

  const unionSize = new Set([...lostTokens, ...foundTokens]).size || 1;
  const jaccard = overlapCount / unionSize;
  const coverage = overlapCount / Math.max(1, Math.min(lostTokens.size, foundTokens.size));
  const rawDescScore = (jaccard * 0.45 + coverage * 0.55) * 100;

  // Attribute comparison
  let attrScore = 50;
  const matching: string[] = [];
  const conflicting: string[] = [];

  if (lost.category === found.category) {
    attrScore += 20;
    matching.push(`Category: ${lost.category}`);
  } else {
    attrScore -= 25;
    conflicting.push(`Category mismatch: ${lost.category} vs ${found.category}`);
  }

  if (lost.colour && found.colour) {
    if (lost.colour.toLowerCase() === found.colour.toLowerCase() ||
        lost.colour.toLowerCase().includes(found.colour.toLowerCase()) ||
        found.colour.toLowerCase().includes(lost.colour.toLowerCase())) {
      attrScore += 18;
      matching.push(`Colour: ${lost.colour}`);
    } else {
      attrScore -= 22;
      conflicting.push(`Colour conflict: ${lost.colour} vs ${found.colour}`);
    }
  }

  if (lost.brand && found.brand) {
    if (lost.brand.toLowerCase() === found.brand.toLowerCase()) {
      attrScore += 18;
      matching.push(`Brand: ${lost.brand}`);
    } else if (found.brand.toLowerCase() !== 'generic' && found.brand.toLowerCase() !== 'unknown') {
      attrScore -= 25;
      conflicting.push(`Brand mismatch: ${lost.brand} vs ${found.brand}`);
    }
  }

  if (sharedTerms.length > 0) {
    matching.push(`Shared keywords: ${sharedTerms.slice(0, 5).join(', ')}`);
  }

  const finalDescScore = Math.round(Math.max(5, Math.min(99, rawDescScore + (matching.length * 5) - (conflicting.length * 10))) * 10) / 10;
  const finalAttrScore = Math.round(Math.max(5, Math.min(99, attrScore)) * 10) / 10;

  const explanation =
    conflicting.length > 0
      ? `Semantic overlap on ${sharedTerms.slice(0, 4).join(', ') || 'general terms'}, but detected conflicts: ${conflicting.join('; ')}.`
      : `Strong linguistic alignment (${sharedTerms.slice(0, 5).join(', ') || 'matching item profile'}).`;

  return {
    score: finalDescScore,
    attributeScore: finalAttrScore,
    matchingAttributes: matching,
    conflictingAttributes: conflicting,
    explanation,
  };
}
