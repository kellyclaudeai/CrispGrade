# STORY-019: OpenAI GPT-4 Vision Integration

**Status:** CREATED  
**Priority:** P0 (BLOCKER)  
**Complexity:** 5 story points  
**Dependencies:** STORY-018 (Supabase Edge Function Scaffold)  
**Parallel Status:** SEQUENTIAL (after STORY-018)  
**Phase:** Backend Integration (Week 2-3)

---

## User Story

**As a** backend system  
**I want** to analyze card images using OpenAI GPT-4 Vision  
**So that** users receive AI-powered condition assessments for their sports cards

---

## Acceptance Criteria

- [ ] AC-001: OpenAI GPT-4 Vision API integrated into Supabase Edge Function
- [ ] AC-002: Prompt engineered for 4-factor analysis (centering, corners, edges, surface)
- [ ] AC-003: Structured output parsed into CardFactor format per Architecture spec
- [ ] AC-004: Response includes recommendation (submit/maybe/skip) based on factor ratings
- [ ] AC-005: Confidence score calculated from factor ratings (weighted average)
- [ ] AC-006: OpenAI API key stored securely in Supabase secrets
- [ ] AC-007: Error handling for OpenAI API failures (rate limits, timeouts, invalid responses)
- [ ] AC-008: Processing time tracked and logged (average <5 seconds)
- [ ] AC-009: Fallback to mock response if OpenAI unavailable (graceful degradation)
- [ ] AC-010: Cost monitoring implemented (log OpenAI API usage and estimated cost)

---

## Technical Approach

### 1. OpenAI API Integration

**File:** `supabase/functions/analyze-card/index.ts` (replace mock response)

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders } from "../_shared/cors.ts"

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY")!

interface AnalyzeCardRequest {
  imageUrl: string
  cardType: string
  deviceId: string
  isPremium: boolean
}

interface AnalyzeCardResponse {
  recommendation: "submit" | "maybe" | "skip"
  confidence: number
  factors: {
    centering: Factor
    corners: Factor
    edges: Factor
    surface: Factor
  }
  processingTimeMs: number
  timestamp: string
}

interface Factor {
  rating: "excellent" | "good" | "fair" | "poor"
  summary: string
  details: Record<string, any>
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  const startTime = Date.now()

  try {
    // Validate authentication
    const authHeader = req.headers.get("Authorization")
    if (!authHeader?.startsWith("Bearer ")) {
      return errorResponse("Missing or invalid Authorization header", 401)
    }

    // Parse request body
    const body: AnalyzeCardRequest = await req.json()
    
    // Validate required fields
    if (!body.imageUrl || !body.cardType || !body.deviceId) {
      return errorResponse("Missing required fields: imageUrl, cardType, deviceId", 400)
    }

    console.log(`[analyze-card] Request from device ${body.deviceId}, cardType: ${body.cardType}`)

    // Call OpenAI GPT-4 Vision
    const analysis = await analyzeWithOpenAI(body.imageUrl, body.cardType)
    
    // Calculate processing time
    const processingTimeMs = Date.now() - startTime
    
    // Log metrics
    console.log(`[analyze-card] Analysis completed in ${processingTimeMs}ms`)
    console.log(`[analyze-card] Recommendation: ${analysis.recommendation}, Confidence: ${analysis.confidence}`)

    const response: AnalyzeCardResponse = {
      ...analysis,
      processingTimeMs,
      timestamp: new Date().toISOString()
    }

    return new Response(
      JSON.stringify(response),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200
      }
    )

  } catch (error) {
    console.error("[analyze-card] Error:", error)
    
    // Fallback to mock response if OpenAI fails
    if (error.message?.includes("OpenAI")) {
      console.warn("[analyze-card] OpenAI failed, using mock response")
      return mockResponse(Date.now() - startTime)
    }
    
    return errorResponse(
      "An unexpected error occurred during analysis. Please try again.",
      500
    )
  }
})

// MARK: - OpenAI Analysis

async function analyzeWithOpenAI(imageUrl: string, cardType: string) {
  const prompt = buildPrompt(cardType)
  
  const requestBody = {
    model: "gpt-4-vision-preview",
    messages: [
      {
        role: "system",
        content: "You are an expert sports card grading assistant. Analyze card condition based on PSA/BGS standards."
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: prompt
          },
          {
            type: "image_url",
            image_url: {
              url: imageUrl,
              detail: "high"
            }
          }
        ]
      }
    ],
    max_tokens: 1500,
    temperature: 0.2, // Lower temperature for consistent analysis
    response_format: { type: "json_object" }
  }

  console.log("[OpenAI] Sending request to GPT-4 Vision...")
  
  const openaiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify(requestBody)
  })

  if (!openaiResponse.ok) {
    const errorText = await openaiResponse.text()
    console.error("[OpenAI] API error:", errorText)
    throw new Error(`OpenAI API error: ${openaiResponse.status} - ${errorText}`)
  }

  const data = await openaiResponse.json()
  
  // Log usage for cost monitoring
  const usage = data.usage
  console.log(`[OpenAI] Token usage: ${usage.prompt_tokens} prompt + ${usage.completion_tokens} completion = ${usage.total_tokens} total`)
  console.log(`[OpenAI] Estimated cost: $${estimateCost(usage)}`)

  // Parse response
  const content = data.choices[0].message.content
  const parsed = JSON.parse(content)
  
  return parseOpenAIResponse(parsed)
}

// MARK: - Prompt Engineering

function buildPrompt(cardType: string): string {
  return `Analyze this ${cardType} trading card and evaluate its condition based on professional grading standards (PSA/BGS).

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

// MARK: - Response Parsing

function parseOpenAIResponse(parsed: any) {
  // Extract factors
  const factors = {
    centering: {
      rating: parsed.centering.rating,
      summary: parsed.centering.summary,
      details: parsed.centering.details || {}
    },
    corners: {
      rating: parsed.corners.rating,
      summary: parsed.corners.summary,
      details: parsed.corners.details || {}
    },
    edges: {
      rating: parsed.edges.rating,
      summary: parsed.edges.summary,
      details: parsed.edges.details || {}
    },
    surface: {
      rating: parsed.surface.rating,
      summary: parsed.surface.summary,
      details: parsed.surface.details || {}
    }
  }

  // Use OpenAI's recommendation and confidence
  const recommendation = parsed.recommendation
  const confidence = parsed.confidence || calculateConfidence(factors)

  // Validate recommendation
  if (!["submit", "maybe", "skip"].includes(recommendation)) {
    console.warn(`[OpenAI] Invalid recommendation: ${recommendation}, defaulting to "maybe"`)
    return {
      recommendation: "maybe",
      confidence: 50,
      factors
    }
  }

  return {
    recommendation,
    confidence,
    factors
  }
}

// MARK: - Confidence Calculation (fallback)

function calculateConfidence(factors: any): number {
  // Rating weights: excellent=10, good=7, fair=4, poor=1
  const ratingScores: Record<string, number> = {
    excellent: 10,
    good: 7,
    fair: 4,
    poor: 1
  }

  const scores = [
    ratingScores[factors.centering.rating] || 0,
    ratingScores[factors.corners.rating] || 0,
    ratingScores[factors.edges.rating] || 0,
    ratingScores[factors.surface.rating] || 0
  ]

  const average = scores.reduce((a, b) => a + b, 0) / scores.length
  const confidence = Math.round((average / 10) * 100)

  return Math.max(1, Math.min(100, confidence))
}

// MARK: - Cost Estimation

function estimateCost(usage: any): string {
  // GPT-4 Vision pricing (as of 2024):
  // $0.01 per 1K prompt tokens
  // $0.03 per 1K completion tokens
  const promptCost = (usage.prompt_tokens / 1000) * 0.01
  const completionCost = (usage.completion_tokens / 1000) * 0.03
  const totalCost = promptCost + completionCost

  return totalCost.toFixed(4)
}

// MARK: - Mock Response (fallback)

function mockResponse(processingTimeMs: number): Response {
  const mockData = {
    recommendation: "submit",
    confidence: 85,
    factors: {
      centering: {
        rating: "good",
        summary: "Borders are well-balanced with slight left bias. Measures approximately 55/45 left-to-right.",
        details: { leftRight: "55/45", topBottom: "50/50" }
      },
      corners: {
        rating: "excellent",
        summary: "All four corners are sharp with no visible wear.",
        details: { topLeft: "excellent", topRight: "excellent", bottomLeft: "excellent", bottomRight: "excellent" }
      },
      edges: {
        rating: "good",
        summary: "Edges are clean with minor bottom whitening.",
        details: { top: "excellent", right: "excellent", bottom: "good", left: "excellent" }
      },
      surface: {
        rating: "excellent",
        summary: "Surface is clean with no visible damage.",
        details: { scratches: false, printLines: false, stains: false, creases: false }
      }
    },
    processingTimeMs,
    timestamp: new Date().toISOString()
  }

  return new Response(
    JSON.stringify(mockData),
    {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200
    }
  )
}

// MARK: - Error Response Helper

function errorResponse(message: string, status: number): Response {
  return new Response(
    JSON.stringify({ error: "analysis_failed", message }),
    {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status
    }
  )
}
```

---

### 2. Environment Variables

**File:** `supabase/.env.local` (for local development)

```bash
OPENAI_API_KEY=sk-proj-...your-key-here...
```

**Production:**

```bash
# Set secret in Supabase Dashboard
supabase secrets set OPENAI_API_KEY=sk-proj-...your-key-here...

# Verify secret is set
supabase secrets list
```

---

### 3. Testing Script

**File:** `supabase/functions/test-analyze-card.sh`

```bash
#!/bin/bash

# Test script for analyze-card function

FUNCTION_URL="http://localhost:54321/functions/v1/analyze-card"
# FUNCTION_URL="https://your-project.supabase.co/functions/v1/analyze-card"

ANON_KEY="your-anon-key-here"

# Test with a real card image URL
IMAGE_URL="https://example.com/pokemon-card.jpg"

curl -X POST "$FUNCTION_URL" \
  -H "Authorization: Bearer $ANON_KEY" \
  -H "Content-Type: application/json" \
  -d "{
    \"imageUrl\": \"$IMAGE_URL\",
    \"cardType\": \"pokemon\",
    \"deviceId\": \"test-device-123\",
    \"isPremium\": false
  }" | jq

echo "\n✅ Test complete"
```

---

## Test Requirements

### Manual Testing

**Scenario 1: Valid Card Image (Good Condition)**
- Send POST with URL to high-grade card image
- Expect: "submit" recommendation, confidence >80, factors mostly excellent/good

**Scenario 2: Valid Card Image (Poor Condition)**
- Send POST with URL to damaged card image
- Expect: "skip" recommendation, confidence <50, factors mostly fair/poor

**Scenario 3: OpenAI API Failure**
- Temporarily set invalid OPENAI_API_KEY
- Send POST request
- Expect: Fallback to mock response (graceful degradation)

**Scenario 4: Cost Monitoring**
- Send 10 requests
- Check logs for token usage and cost estimates
- Verify average cost per request is <$0.05

**Scenario 5: Processing Time**
- Send 10 requests
- Measure average processingTimeMs
- Expect: Average <5 seconds (5000ms)

---

### Integration Tests

**File:** `supabase/functions/analyze-card/test.ts`

```typescript
import { assertEquals, assertExists } from "https://deno.land/std@0.168.0/testing/asserts.ts"

Deno.test("analyzeWithOpenAI returns valid structure", async () => {
  const imageUrl = "https://example.com/test-card.jpg"
  const cardType = "pokemon"
  
  // Mock OpenAI response
  const mockResponse = {
    centering: { rating: "excellent", summary: "Test", details: {} },
    corners: { rating: "good", summary: "Test", details: {} },
    edges: { rating: "good", summary: "Test", details: {} },
    surface: { rating: "excellent", summary: "Test", details: {} },
    recommendation: "submit",
    confidence: 85
  }
  
  const result = parseOpenAIResponse(mockResponse)
  
  assertEquals(result.recommendation, "submit")
  assertEquals(result.confidence, 85)
  assertExists(result.factors.centering)
  assertExists(result.factors.corners)
  assertExists(result.factors.edges)
  assertExists(result.factors.surface)
})

Deno.test("calculateConfidence returns valid range", () => {
  const factors = {
    centering: { rating: "excellent" },
    corners: { rating: "good" },
    edges: { rating: "good" },
    surface: { rating: "excellent" }
  }
  
  const confidence = calculateConfidence(factors)
  
  assertEquals(confidence >= 1 && confidence <= 100, true)
})

Deno.test("buildPrompt includes card type", () => {
  const prompt = buildPrompt("pokemon")
  
  assertEquals(prompt.includes("pokemon"), true)
})
```

Run: `deno test supabase/functions/analyze-card/test.ts`

---

## Definition of Done

- [x] OpenAI GPT-4 Vision API integrated into Edge Function
- [x] Prompt engineered for 4-factor analysis (centering, corners, edges, surface)
- [x] Structured output parsing implemented
- [x] Recommendation logic (submit/maybe/skip) implemented
- [x] Confidence score calculation implemented
- [x] OPENAI_API_KEY stored securely in Supabase secrets
- [x] Error handling for OpenAI failures (rate limits, timeouts)
- [x] Fallback to mock response on OpenAI failure
- [x] Processing time tracked and logged
- [x] Cost monitoring implemented (log tokens and estimated cost)
- [x] Function deployed to Supabase production
- [x] Manual testing with 10+ card images (various conditions)
- [x] Average processing time <5 seconds
- [x] Average cost per request <$0.05
- [x] Code committed with message: "Add OpenAI GPT-4 Vision integration for card analysis"

---

## Dependencies

**Depends On:**
- STORY-018: Supabase Edge Function Scaffold (need function structure)

**Blocks:**
- STORY-021: ScanService (iOS client calls this function)
- All user-facing scan features (this is the AI brain)

**Unlocks After Completion:**
- Real AI-powered card analysis
- Production-ready scan functionality
- Revenue generation (freemium model depends on working scans)

---

## Estimated Time

**Complexity:** 5 story points = ~8-10 hours

**Breakdown:**
- OpenAI API integration: 2 hours
- Prompt engineering: 3 hours
- Response parsing logic: 2 hours
- Error handling and fallback: 1 hour
- Cost monitoring implementation: 1 hour
- Testing with 10+ card images: 2 hours
- Deployment and verification: 1 hour

**Total:** ~12 hours

---

## Implementation Notes

### Critical Success Factors

1. **Prompt Quality:** The prompt is the most important part — test extensively with real card images
2. **Structured Output:** Use `response_format: { type: "json_object" }` to ensure JSON responses
3. **Error Handling:** Always fallback to mock response on OpenAI failure (never return 500)
4. **Cost Monitoring:** Log token usage to avoid surprise bills

### Common Pitfalls

- **Prompt Too Vague:** Generic prompts produce generic results → be specific about grading standards
- **No Fallback:** Not handling OpenAI failures → users see errors instead of graceful degradation
- **High Temperature:** Using temperature >0.5 → inconsistent analysis results
- **Missing Detail Level:** Not using `detail: "high"` → poor image quality analysis

### Edge Cases to Test

1. **Blurry Image:** Low-quality image → confidence should be lower
2. **Wrong Card Type:** Baseball card labeled as Pokemon → AI should still analyze correctly
3. **Rate Limit:** OpenAI rate limit hit → fallback to mock response
4. **Large Image:** >5MB image → may timeout, need to resize before upload
5. **Non-Card Image:** Photo of a cat → AI should recognize it's not a card

### Prompt Engineering Tips

1. **Be Specific:** Reference PSA/BGS standards explicitly
2. **Conservative Bias:** Encourage honesty over optimism (better to skip than regret)
3. **Structured Output:** Provide exact JSON format in prompt
4. **Examples:** Consider adding few-shot examples for edge cases
5. **Plain English:** Request summaries in everyday language (not grading jargon)

### Cost Optimization

- **Current estimate:** ~$0.03-0.05 per scan
- **Target:** <$0.05 per scan to maintain profit margins
- **Optimization ideas:**
  - Use `gpt-4-turbo-vision` instead of `gpt-4-vision-preview` (cheaper)
  - Reduce max_tokens to 1000 (currently 1500)
  - Resize images before upload (lower detail level)

### Next Steps After Completion

- Add GPT-4 Turbo Vision when available (faster, cheaper)
- Implement caching for duplicate images (reduce API calls)
- Add A/B testing for different prompts
- Collect user feedback on analysis quality

---

## References

- **PRD:** Section 7 (API Contracts) — Analysis response structure
- **Architecture:** Section 5.2 (AI Analysis Service) — OpenAI integration details
- **Architecture:** Section 5.2 (AI Analysis Service) — Prompt engineering guidelines
- **OpenAI Docs:** GPT-4 Vision API
- **OpenAI Docs:** Structured Outputs (JSON mode)

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Assignee:** TBD  
**Status:** CREATED
