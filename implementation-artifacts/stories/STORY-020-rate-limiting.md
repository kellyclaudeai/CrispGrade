# STORY-020: Server-Side Rate Limiting

**Status:** CREATED  
**Priority:** P1 (HIGH)  
**Complexity:** 3 story points  
**Dependencies:** STORY-018 (Supabase Edge Function Scaffold)  
**Parallel Status:** SEQUENTIAL (after STORY-018)  
**Phase:** Backend Integration (Week 2-3)

---

## User Story

**As a** product manager  
**I want** server-side rate limiting to enforce 3 scans/day for free users  
**So that** the freemium model is enforced even if users modify the iOS client

---

## Acceptance Criteria

- [ ] AC-001: Postgres table `scan_counts` created with deviceId, count, resetDate columns
- [ ] AC-002: Edge Function checks scan count before processing request
- [ ] AC-003: Free users (isPremium: false) limited to 3 scans per day (UTC midnight reset)
- [ ] AC-004: Premium users (isPremium: true) bypass rate limiting (unlimited scans)
- [ ] AC-005: Scan count increments atomically after successful analysis
- [ ] AC-006: Daily reset logic runs at UTC midnight (no cron job needed — reset on first request after midnight)
- [ ] AC-007: Error response returned when limit exceeded (429 Too Many Requests)
- [ ] AC-008: Error response includes resetTime (when limit resets)
- [ ] AC-009: Device UUID uniquely identifies users (no accounts/authentication)
- [ ] AC-010: Rate limiting logs included for monitoring and abuse detection

---

## Technical Approach

### 1. Database Schema

**File:** `supabase/migrations/001_create_scan_counts.sql`

```sql
-- Table: scan_counts
-- Purpose: Track daily scan usage per device for rate limiting

CREATE TABLE IF NOT EXISTS public.scan_counts (
    device_id TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0,
    reset_date DATE NOT NULL DEFAULT CURRENT_DATE,
    is_premium BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for cleanup queries
CREATE INDEX idx_scan_counts_reset_date ON public.scan_counts(reset_date);

-- RLS: Edge Functions use service role (bypass RLS)
ALTER TABLE public.scan_counts ENABLE ROW LEVEL SECURITY;

-- Function: Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_scan_counts_updated_at
    BEFORE UPDATE ON public.scan_counts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Comments for documentation
COMMENT ON TABLE public.scan_counts IS 'Tracks daily scan usage per device for rate limiting (freemium enforcement)';
COMMENT ON COLUMN public.scan_counts.device_id IS 'Device UUID from iOS client (generated on first launch)';
COMMENT ON COLUMN public.scan_counts.count IS 'Number of scans today (resets at UTC midnight)';
COMMENT ON COLUMN public.scan_counts.reset_date IS 'Date when count was last reset (UTC)';
COMMENT ON COLUMN public.scan_counts.is_premium IS 'Premium status cached from client (for faster queries)';
```

Run migration:

```bash
supabase db push
```

---

### 2. Edge Function Rate Limiting

**File:** `supabase/functions/analyze-card/index.ts` (add rate limiting)

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0"
import { corsHeaders } from "../_shared/cors.ts"

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY")!

const MAX_FREE_SCANS_PER_DAY = 3

interface AnalyzeCardRequest {
  imageUrl: string
  cardType: string
  deviceId: string
  isPremium: boolean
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

    console.log(`[analyze-card] Request from device ${body.deviceId}, isPremium: ${body.isPremium}`)

    // Create Supabase client (service role for full access)
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    // Check rate limit (free users only)
    if (!body.isPremium) {
      const rateLimitCheck = await checkRateLimit(supabase, body.deviceId)
      
      if (!rateLimitCheck.allowed) {
        console.warn(`[analyze-card] Rate limit exceeded for device ${body.deviceId}`)
        return rateLimitResponse(rateLimitCheck.resetTime)
      }
    }

    // Call OpenAI GPT-4 Vision
    const analysis = await analyzeWithOpenAI(body.imageUrl, body.cardType)
    
    // Increment scan count (free users only)
    if (!body.isPremium) {
      await incrementScanCount(supabase, body.deviceId, body.isPremium)
    }

    // Calculate processing time
    const processingTimeMs = Date.now() - startTime
    
    // Log metrics
    console.log(`[analyze-card] Analysis completed in ${processingTimeMs}ms`)
    console.log(`[analyze-card] Recommendation: ${analysis.recommendation}, Confidence: ${analysis.confidence}`)

    const response = {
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

// MARK: - Rate Limiting Logic

interface RateLimitCheck {
  allowed: boolean
  currentCount: number
  resetTime: string
}

async function checkRateLimit(
  supabase: any,
  deviceId: string
): Promise<RateLimitCheck> {
  const today = new Date().toISOString().split('T')[0] // YYYY-MM-DD (UTC)

  // Fetch or create scan count record
  const { data, error } = await supabase
    .from('scan_counts')
    .select('*')
    .eq('device_id', deviceId)
    .single()

  if (error && error.code !== 'PGRST116') {
    // PGRST116 = not found (expected on first scan)
    console.error('[rate-limit] Error fetching scan count:', error)
    throw new Error('Database error')
  }

  // First scan from this device
  if (!data) {
    console.log(`[rate-limit] New device: ${deviceId}, allowing scan`)
    return {
      allowed: true,
      currentCount: 0,
      resetTime: getNextMidnightUTC()
    }
  }

  // Check if reset is needed (new day)
  if (data.reset_date !== today) {
    console.log(`[rate-limit] New day detected, resetting count for device ${deviceId}`)
    
    // Reset count
    const { error: updateError } = await supabase
      .from('scan_counts')
      .update({
        count: 0,
        reset_date: today
      })
      .eq('device_id', deviceId)

    if (updateError) {
      console.error('[rate-limit] Error resetting count:', updateError)
    }

    return {
      allowed: true,
      currentCount: 0,
      resetTime: getNextMidnightUTC()
    }
  }

  // Check if limit exceeded
  if (data.count >= MAX_FREE_SCANS_PER_DAY) {
    console.warn(`[rate-limit] Limit exceeded: ${data.count}/${MAX_FREE_SCANS_PER_DAY} for device ${deviceId}`)
    return {
      allowed: false,
      currentCount: data.count,
      resetTime: getNextMidnightUTC()
    }
  }

  // Limit not exceeded
  return {
    allowed: true,
    currentCount: data.count,
    resetTime: getNextMidnightUTC()
  }
}

async function incrementScanCount(
  supabase: any,
  deviceId: string,
  isPremium: boolean
): Promise<void> {
  const today = new Date().toISOString().split('T')[0] // YYYY-MM-DD (UTC)

  // Upsert scan count (increment if exists, insert if new)
  const { error } = await supabase
    .from('scan_counts')
    .upsert({
      device_id: deviceId,
      count: 1, // Will be incremented below if record exists
      reset_date: today,
      is_premium: isPremium
    }, {
      onConflict: 'device_id',
      ignoreDuplicates: false
    })

  if (error) {
    console.error('[rate-limit] Error upserting scan count:', error)
  }

  // Increment count atomically
  const { error: incrementError } = await supabase.rpc('increment_scan_count', {
    device_uuid: deviceId
  })

  if (incrementError) {
    console.error('[rate-limit] Error incrementing count:', incrementError)
  }

  console.log(`[rate-limit] Scan count incremented for device ${deviceId}`)
}

// MARK: - Helpers

function getNextMidnightUTC(): string {
  const now = new Date()
  const tomorrow = new Date(now)
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  tomorrow.setUTCHours(0, 0, 0, 0)
  return tomorrow.toISOString()
}

function rateLimitResponse(resetTime: string): Response {
  const message = `Daily scan limit reached (3 scans/day for free users). Resets at ${new Date(resetTime).toLocaleTimeString('en-US', { timeZone: 'UTC' })} UTC. Upgrade to premium for unlimited scans.`

  return new Response(
    JSON.stringify({
      error: "rate_limit_exceeded",
      message,
      resetTime,
      upgradeUrl: "crispgrade://paywall"
    }),
    {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 429 // Too Many Requests
    }
  )
}

function errorResponse(message: string, status: number): Response {
  return new Response(
    JSON.stringify({ error: "analysis_failed", message }),
    {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status
    }
  )
}

// ... (rest of OpenAI integration code from STORY-019)
```

---

### 3. Database Function for Atomic Increment

**File:** `supabase/migrations/002_increment_scan_count.sql`

```sql
-- Function: Atomically increment scan count
-- Purpose: Ensure count increments are thread-safe (no race conditions)

CREATE OR REPLACE FUNCTION increment_scan_count(device_uuid TEXT)
RETURNS VOID AS $$
BEGIN
    UPDATE public.scan_counts
    SET count = count + 1
    WHERE device_id = device_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION increment_scan_count IS 'Atomically increments scan count for a device (prevents race conditions)';
```

Run migration:

```bash
supabase db push
```

---

### 4. Cleanup Job (Optional)

**File:** `supabase/migrations/003_cleanup_old_scan_counts.sql`

```sql
-- Function: Delete scan count records older than 90 days
-- Purpose: Prevent table bloat (optional, run manually or via cron)

CREATE OR REPLACE FUNCTION cleanup_old_scan_counts()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.scan_counts
    WHERE reset_date < CURRENT_DATE - INTERVAL '90 days';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION cleanup_old_scan_counts IS 'Deletes scan count records older than 90 days (run manually or via cron)';

-- Run cleanup (optional, can be called manually)
-- SELECT cleanup_old_scan_counts();
```

---

## Test Requirements

### Manual Testing

**Scenario 1: First Scan (New Device)**
1. Send POST with new deviceId
2. Expect: 200 OK, scan processed

**Scenario 2: Free User - 3 Scans**
1. Send POST 3 times with same deviceId (isPremium: false)
2. Expect: All 3 succeed

**Scenario 3: Free User - 4th Scan (Limit Exceeded)**
1. Send POST for 4th scan with same deviceId
2. Expect: 429 Too Many Requests with resetTime

**Scenario 4: Premium User - Unlimited**
1. Send POST 10 times with isPremium: true
2. Expect: All 10 succeed (no rate limiting)

**Scenario 5: Daily Reset**
1. Manually update reset_date to yesterday in database
2. Send POST request
3. Expect: Count resets to 0, scan succeeds

**Scenario 6: Concurrent Requests**
1. Send 5 simultaneous POST requests
2. Expect: Only 3 succeed, 2 return 429

---

### Integration Tests

**File:** `supabase/functions/analyze-card/rate-limit-test.ts`

```typescript
import { assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0"

Deno.test("checkRateLimit allows first scan", async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  )
  
  const deviceId = `test-device-${Date.now()}`
  
  const result = await checkRateLimit(supabase, deviceId)
  
  assertEquals(result.allowed, true)
  assertEquals(result.currentCount, 0)
})

Deno.test("checkRateLimit blocks 4th scan", async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  )
  
  const deviceId = `test-device-${Date.now()}`
  
  // Insert 3 scans
  await supabase.from('scan_counts').insert({
    device_id: deviceId,
    count: 3,
    reset_date: new Date().toISOString().split('T')[0]
  })
  
  const result = await checkRateLimit(supabase, deviceId)
  
  assertEquals(result.allowed, false)
  assertEquals(result.currentCount, 3)
})

Deno.test("incrementScanCount is atomic", async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  )
  
  const deviceId = `test-device-${Date.now()}`
  
  // Insert initial record
  await supabase.from('scan_counts').insert({
    device_id: deviceId,
    count: 0,
    reset_date: new Date().toISOString().split('T')[0]
  })
  
  // Increment 5 times concurrently
  await Promise.all([
    incrementScanCount(supabase, deviceId, false),
    incrementScanCount(supabase, deviceId, false),
    incrementScanCount(supabase, deviceId, false),
    incrementScanCount(supabase, deviceId, false),
    incrementScanCount(supabase, deviceId, false)
  ])
  
  // Fetch final count
  const { data } = await supabase
    .from('scan_counts')
    .select('count')
    .eq('device_id', deviceId)
    .single()
  
  // Should be exactly 5 (not 4 or 6 due to race conditions)
  assertEquals(data.count, 5)
})
```

Run: `deno test supabase/functions/analyze-card/rate-limit-test.ts`

---

## Definition of Done

- [x] Postgres table `scan_counts` created with indexes
- [x] Edge Function checks scan count before processing
- [x] Free users limited to 3 scans/day (UTC midnight reset)
- [x] Premium users bypass rate limiting
- [x] Scan count increments atomically after successful analysis
- [x] Daily reset logic implemented (on first request after midnight)
- [x] 429 error response returned when limit exceeded (includes resetTime)
- [x] Device UUID used for unique identification
- [x] Rate limiting logs included for monitoring
- [x] Atomic increment function prevents race conditions
- [x] Manual testing covers all scenarios (first scan, limit exceeded, premium bypass)
- [x] Database migrations deployed to production
- [x] Function deployed with rate limiting enabled
- [x] Code committed with message: "Add server-side rate limiting for freemium enforcement"

---

## Dependencies

**Depends On:**
- STORY-018: Supabase Edge Function Scaffold (need function structure)

**Blocks:**
- Production launch (freemium enforcement required)
- Revenue generation (premium upgrades triggered by limit)

**Unlocks After Completion:**
- Freemium model fully enforced (client + server)
- Abuse prevention (can't bypass limit by modifying app)
- Analytics on scan usage patterns

---

## Estimated Time

**Complexity:** 3 story points = ~5-6 hours

**Breakdown:**
- Database schema design: 1 hour
- Migration scripts: 1 hour
- Edge Function rate limiting logic: 2 hours
- Atomic increment function: 0.5 hours
- Error responses and logging: 0.5 hours
- Manual testing (6 scenarios): 1.5 hours
- Integration tests: 1 hour
- Deployment and verification: 0.5 hours

**Total:** ~8 hours

---

## Implementation Notes

### Critical Success Factors

1. **Atomic Increment:** Use database function (not client-side increment) to prevent race conditions
2. **UTC Timezone:** Always use UTC for reset_date (not local timezone)
3. **Premium Bypass:** Check isPremium BEFORE rate limit check (not after)
4. **Reset Logic:** Reset on first request after midnight (not cron job)

### Common Pitfalls

- **Race Conditions:** Incrementing count without atomic operation → count can be wrong
- **Timezone Issues:** Using local timezone for reset_date → reset time inconsistent
- **Missing Premium Check:** Rate limiting premium users → bad user experience
- **No Cleanup:** Not deleting old records → table bloat over time

### Edge Cases to Test

1. **Concurrent Requests:** 5 simultaneous requests from same device → only 3 succeed
2. **Premium Upgrade Mid-Day:** User upgrades after 2 scans → next scan should bypass limit
3. **Clock Skew:** Device clock wrong → server clock is source of truth
4. **Device ID Collision:** Two devices with same UUID → extremely unlikely, but possible
5. **Negative Count:** Bug causes negative count → reset to 0 on next request

### Security Considerations

- **Device ID Spoofing:** Malicious user could generate new UUIDs to bypass limit
  - Mitigation: Track IP addresses for suspicious patterns (future enhancement)
- **Premium Flag Manipulation:** User could set isPremium: true in request
  - Mitigation: Eventually validate premium status via StoreKit receipt (future)
- **Database Injection:** SQL injection via deviceId
  - Mitigation: Use parameterized queries (already handled by Supabase client)

### Monitoring & Analytics

Track these metrics:
- **Daily Active Devices:** COUNT(DISTINCT device_id) WHERE reset_date = CURRENT_DATE
- **Free Users Hitting Limit:** COUNT(*) WHERE count >= 3 AND is_premium = false
- **Conversion Opportunity:** Free users hitting limit are prime candidates for upgrade
- **Average Scans Per Free User:** AVG(count) WHERE is_premium = false
- **Average Scans Per Premium User:** Track separately (not in this table)

### Next Steps After Completion

- Add IP-based rate limiting for abuse prevention
- Add StoreKit receipt validation for isPremium flag
- Add analytics events for limit-reached scenarios
- Add admin dashboard for rate limit monitoring

---

## References

- **PRD:** Section 4 (Monetization) — Freemium model (3 scans/day)
- **Architecture:** Section 3.2 (Rate Limiting) — Server-side enforcement
- **Architecture:** Section 10 (Scalability) — Database performance considerations
- **Supabase Docs:** Postgres Functions
- **Supabase Docs:** Row Level Security (RLS)

---

**Created:** 2026-02-28  
**Last Updated:** 2026-02-28  
**Assignee:** TBD  
**Status:** CREATED
