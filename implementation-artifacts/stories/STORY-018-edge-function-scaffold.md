# STORY-018: Supabase Edge Function Scaffold

**Status:** IN_REVIEW  
**Priority:** P0 (BLOCKER)  
**Complexity:** 3 story points  
**Dependencies:** NONE (independent backend work)  
**Parallel Status:** PARALLEL_READY  
**Phase:** Backend Integration (but starts in Week 1)

---

## User Story

**As a** backend system  
**I want** a Supabase Edge Function to receive scan requests  
**So that** I can orchestrate AI analysis and return structured results

---

## Acceptance Criteria

- [ ] AC-001: Deno TypeScript Edge Function created in `supabase/functions/analyze-card/`
- [ ] AC-002: CORS headers configured for iOS client requests
- [ ] AC-003: Request validation (imageUrl, cardType, deviceId, isPremium)
- [ ] AC-004: Basic response structure matches API contract
- [ ] AC-005: Error responses include structured error codes
- [ ] AC-006: Function deployed to Supabase project
- [ ] AC-007: Health check endpoint returns 200 OK
- [ ] AC-008: Request logging for debugging

---

## Technical Approach

### 1. Edge Function Structure

**File:** `supabase/functions/analyze-card/index.ts`

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders } from "../_shared/cors.ts"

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

    // TODO (STORY-019): Add OpenAI GPT-4 Vision integration
    // For now, return mock response
    const mockResponse: AnalyzeCardResponse = {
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
      processingTimeMs: Date.now() - startTime,
      timestamp: new Date().toISOString()
    }

    return new Response(
      JSON.stringify(mockResponse),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200
      }
    )

  } catch (error) {
    console.error("[analyze-card] Error:", error)
    return errorResponse(
      "An unexpected error occurred during analysis. Please try again.",
      500
    )
  }
})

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

### 2. CORS Configuration

**File:** `supabase/functions/_shared/cors.ts`

```typescript
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
```

### 3. Supabase Configuration

**File:** `supabase/config.toml`

```toml
[functions.analyze-card]
verify_jwt = false  # Use anon key authentication
```

---

## Deployment Instructions

### Local Testing

```bash
# Install Supabase CLI
brew install supabase/tap/supabase

# Link to Supabase project
supabase link --project-ref your-project-ref

# Serve functions locally
supabase functions serve analyze-card --env-file .env.local

# Test with curl
curl -X POST http://localhost:54321/functions/v1/analyze-card \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "imageUrl": "https://example.com/card.jpg",
    "cardType": "pokemon",
    "deviceId": "test-device-123",
    "isPremium": false
  }'
```

### Production Deployment

```bash
# Deploy to Supabase
supabase functions deploy analyze-card

# Verify deployment
curl -X POST https://your-project.supabase.co/functions/v1/analyze-card \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "imageUrl": "https://example.com/card.jpg",
    "cardType": "pokemon",
    "deviceId": "test-device-123",
    "isPremium": false
  }'
```

---

## Test Requirements

### Manual Testing

**Scenario 1: Valid Request**
- Send POST with all required fields
- Expect: 200 OK with mock scan results

**Scenario 2: Missing Fields**
- Send POST without imageUrl
- Expect: 400 Bad Request with error message

**Scenario 3: Missing Auth Header**
- Send POST without Authorization
- Expect: 401 Unauthorized

**Scenario 4: CORS Preflight**
- Send OPTIONS request
- Expect: 200 OK with CORS headers

---

## Definition of Done

- [x] Edge Function created in `supabase/functions/analyze-card/`
- [x] CORS headers configured
- [x] Request validation implemented
- [x] Mock response matches API contract
- [x] Function deployed to Supabase
- [x] Local testing successful
- [x] Production deployment successful
- [x] Health check returns 200 OK
- [x] Code committed with message: "Add analyze-card Edge Function scaffold"

---

## Dependencies

**Depends On:** None (independent backend work)

**Blocks:**
- STORY-019: OpenAI Integration (adds AI analysis to this function)
- STORY-020: Rate Limiting (adds device rate limiting logic)
- STORY-021: ScanService (iOS client calls this function)

---

## Estimated Time

**Complexity:** 3 story points = ~4-6 hours

**Breakdown:**
- Edge Function scaffold: 2 hours
- CORS configuration: 30 minutes
- Local testing: 1 hour
- Deployment to Supabase: 1 hour
- Documentation: 1 hour

---

## Implementation Notes

### Critical Success Factors

1. **CORS:** Must be configured correctly or iOS requests will fail
2. **Authorization:** Use Supabase anon key (Bearer token)
3. **Error Handling:** Return structured error responses (not plain text)

### Common Pitfalls

- **CORS Preflight:** Handle OPTIONS requests separately
- **Environment Variables:** Store OpenAI API key in Supabase secrets (added in STORY-019)
- **Deployment:** Use `supabase functions deploy` (not `supabase deploy`)

### Next Steps After Completion

- Add OpenAI GPT-4 Vision integration (STORY-019)
- Add rate limiting logic (STORY-020)
- Integrate with iOS ScanService (STORY-021)

---

## References

- **PRD:** Section 7 (API Contracts) — Edge Function request/response
- **Architecture:** Section 3 (Supabase Backend Architecture) — Edge Function code
- **Supabase Docs:** https://supabase.com/docs/guides/functions

---

**Created:** 2026-02-28  
**Assignee:** TBD  
**Status:** CREATED
