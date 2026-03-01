// Prompt engineering for GPT-4 Vision card analysis

/**
 * Build analysis prompt for specific card type
 * @param cardType Type of card (pokemon, sports, magic, yugioh, other)
 * @returns Engineered prompt for GPT-4 Vision
 */
export function buildPrompt(cardType: string): string {
  const cardTypeLabel = getCardTypeLabel(cardType)
  
  return `Analyze this ${cardTypeLabel} trading card and evaluate its condition based on professional grading standards (PSA/BGS).

IMPORTANT: You are a PRE-SCREENING tool, not a grade predictor. Your goal is to help collectors decide if a card is WORTH submitting for grading, not to predict the exact grade.

Evaluate these 4 factors:

1. **Centering**: Measure left-to-right and top-to-bottom border balance. Ideal is 50/50, but 55/45 or better is acceptable for high grades. Look for:
   - Left-right border ratio
   - Top-bottom border ratio
   - Any obvious off-centering

2. **Corners**: Examine all four corners for wear, whitening, or fraying. Rate each corner separately, then provide an overall assessment. Look for:
   - Sharp vs rounded corners
   - Whitening or chipping
   - Uniformity across all corners

3. **Edges**: Check all four edges for whitening, chipping, or roughness. Pay special attention to the back edges. Look for:
   - Edge whitening (common on dark borders)
   - Chipping or roughness
   - Consistent edge quality

4. **Surface**: Inspect front and back for scratches, print lines, creases, stains, or other defects. Look for:
   - Scratches or scuffs
   - Print lines or defects
   - Creases or indentations
   - Stains or discoloration

For each factor, provide:
- **rating**: "excellent", "good", "fair", or "poor"
- **summary**: 1-2 sentence plain-English explanation
- **details**: Specific measurements or observations (as a JSON object)

Then provide an overall **recommendation**:
- **"submit"**: 3+ excellent/good factors, likely PSA 8+ candidate, worth grading
- **"maybe"**: Mixed results, borderline submission, user should consider value vs grading cost
- **"skip"**: 2+ fair/poor factors, not worth grading costs

Calculate **confidence** (0-100) based on image quality and factor consistency.

Respond ONLY with valid JSON in this format:
{
  "centering": {
    "rating": "excellent" | "good" | "fair" | "poor",
    "summary": "Brief explanation",
    "details": { "leftRight": "52/48", "topBottom": "50/50" }
  },
  "corners": {
    "rating": "excellent" | "good" | "fair" | "poor",
    "summary": "Brief explanation",
    "details": { "topLeft": "excellent", "topRight": "good", "bottomLeft": "excellent", "bottomRight": "good" }
  },
  "edges": {
    "rating": "excellent" | "good" | "fair" | "poor",
    "summary": "Brief explanation",
    "details": { "top": "excellent", "right": "good", "bottom": "good", "left": "excellent" }
  },
  "surface": {
    "rating": "excellent" | "good" | "fair" | "poor",
    "summary": "Brief explanation",
    "details": { "scratches": false, "printLines": false, "stains": false, "creases": false }
  },
  "recommendation": "submit" | "maybe" | "skip",
  "confidence": 85
}

Be honest and conservative. It's better to discourage a submission than to give false hope.`
}

/**
 * Get human-readable label for card type
 * @param cardType Card type identifier
 * @returns Human-readable label
 */
function getCardTypeLabel(cardType: string): string {
  const labels: Record<string, string> = {
    pokemon: "Pokémon",
    sports: "sports",
    magic: "Magic: The Gathering",
    yugioh: "Yu-Gi-Oh!",
    other: "collectible"
  }
  
  return labels[cardType] || "trading"
}

/**
 * Build card-type-specific guidance (for future enhancement)
 * Currently returns empty string, but could include specific tips per card type
 * @param cardType Card type identifier
 * @returns Additional guidance string
 */
export function getCardTypeGuidance(cardType: string): string {
  // Future enhancement: Add card-type-specific grading nuances
  // For example:
  // - Pokemon: Watch for edge whitening on holofoil cards
  // - Sports: Check for print dots (common on older Topps)
  // - Magic: Black borders show wear easily
  // - YuGiOh: Foil warping is common
  
  return ""
}
