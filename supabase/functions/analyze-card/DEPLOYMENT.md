# Deployment Guide - STORY-020 Rate Limiting

Step-by-step deployment instructions for server-side rate limiting.

## Prerequisites

- [ ] Supabase CLI installed (`npm install -g supabase`)
- [ ] Supabase project created (local or production)
- [ ] Environment variables configured (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

## Local Development

### 1. Start Supabase

```bash
cd /Users/austenallred/clawd/bmad-factory/projects/crispgrade/supabase
supabase start
```

**Expected Output:**
```
Started supabase local development setup.
         API URL: http://localhost:54321
          DB URL: postgresql://postgres:postgres@localhost:54322/postgres
      Studio URL: http://localhost:54323
    Anon key: eyJ...
Service role key: eyJ...
```

### 2. Apply Migrations

```bash
supabase db reset
```

**Expected Output:**
```
Applying migration 001_create_scan_counts.sql...
Applying migration 002_increment_scan_count.sql...
Applying migration 003_cleanup_old_scan_counts.sql...
Migrations applied successfully.
```

**Verify:**
```bash
supabase db diff
# Should show no pending changes
```

### 3. Test Migrations

```sql
-- Open DB shell
supabase db shell

-- Verify table
SELECT * FROM public.scan_counts;

-- Verify function
SELECT increment_scan_count('test-device');

-- Clean up test data
DELETE FROM public.scan_counts WHERE device_id = 'test-device';
```

### 4. Start Edge Function

```bash
supabase functions serve analyze-card --env-file .env.local
```

**Expected Output:**
```
Serving functions on http://localhost:54321/functions/v1/
  - analyze-card
```

### 5. Test Rate Limiting

**Test 1: First Scan (Should Succeed)**
```bash
curl -X POST http://localhost:54321/functions/v1/analyze-card \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "deviceId": "test-device-local",
    "isPremium": false,
    "imageUrl": "https://example.com/card.jpg",
    "cardType": "pokemon"
  }'
```

**Expected:** 200 OK with analysis response

**Test 2: Check Scan Count**
```sql
SELECT * FROM public.scan_counts WHERE device_id = 'test-device-local';
-- Expected: count = 1
```

**Test 3: Exhaust Limit**
```bash
# Send 2 more requests (total 3)
# Then send 4th request

curl -X POST http://localhost:54321/functions/v1/analyze-card \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "deviceId": "test-device-local",
    "isPremium": false,
    "imageUrl": "https://example.com/card.jpg",
    "cardType": "pokemon"
  }'
```

**Expected (4th request):** 429 Too Many Requests
```json
{
  "error": "rate_limit_exceeded",
  "message": "Daily scan limit reached...",
  "resetTime": "2026-02-29T00:00:00.000Z",
  "currentCount": 3,
  "maxScans": 3,
  "upgradeUrl": "crispgrade://paywall"
}
```

**Test 4: Premium Bypass**
```bash
curl -X POST http://localhost:54321/functions/v1/analyze-card \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "deviceId": "premium-device",
    "isPremium": true,
    "imageUrl": "https://example.com/card.jpg",
    "cardType": "pokemon"
  }'
```

**Expected:** 200 OK (no rate limit check)

**Check Logs:**
```
[analyze-card] Premium user - bypassing rate limit
```

---

## Production Deployment

### 1. Link to Production

```bash
supabase link --project-ref YOUR_PROJECT_REF
```

**Prompt:** Enter your database password  
**Find:** Supabase Dashboard → Settings → Database → Password

### 2. Apply Migrations

```bash
supabase db push
```

**Output:**
```
Applying migration 001_create_scan_counts.sql...
Applying migration 002_increment_scan_count.sql...
Applying migration 003_cleanup_old_scan_counts.sql...
Migrations applied to production.
```

**Verify:**
```bash
supabase db diff --linked
# Should show no differences
```

### 3. Set Environment Variables

**Supabase Dashboard:**
1. Navigate to: Settings → Edge Functions → Environment Variables
2. Add/verify:
   - `SUPABASE_URL` (auto-set)
   - `SUPABASE_SERVICE_ROLE_KEY` (auto-set)
   - `OPENAI_API_KEY` (required for STORY-019)

### 4. Deploy Edge Function

```bash
supabase functions deploy analyze-card
```

**Output:**
```
Deploying function analyze-card...
✓ Function deployed successfully
  URL: https://YOUR_PROJECT_REF.supabase.co/functions/v1/analyze-card
```

### 5. Test Production

**Test with curl:**
```bash
curl -X POST https://YOUR_PROJECT_REF.supabase.co/functions/v1/analyze-card \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "deviceId": "prod-test-device",
    "isPremium": false,
    "imageUrl": "https://example.com/card.jpg",
    "cardType": "pokemon"
  }'
```

**Expected:** 200 OK

**Verify in Database:**
1. Open Supabase Studio: https://app.supabase.com
2. Navigate to: Table Editor → scan_counts
3. Check for record with `device_id = 'prod-test-device'`

### 6. Test iOS Client

**Update NetworkClient.swift:**
```swift
// Update base URL to production
let baseURL = "https://YOUR_PROJECT_REF.supabase.co/functions/v1"
```

**Test Flow:**
1. Launch app on device/simulator
2. Scan 3 cards (should all succeed)
3. Attempt 4th scan (should show paywall or error)

**Expected Logs:**
```
[NetworkClient] Rate limit exceeded: 429
[PaywallManager] Triggering paywall for rate limit
```

---

## Monitoring

### Logs

**View Edge Function Logs:**
```bash
supabase functions logs analyze-card
```

**Filter for Rate Limiting:**
```bash
supabase functions logs analyze-card | grep "rate-limit"
```

**Expected Patterns:**
```
[rate-limit] New device detected: abc-123, allowing scan
[rate-limit] Scan allowed: 2/3 for device abc-123
[rate-limit] Limit exceeded: 3/3 for device abc-123
```

### Database Queries

**Active Users Today:**
```sql
SELECT COUNT(DISTINCT device_id) 
FROM scan_counts 
WHERE reset_date = CURRENT_DATE;
```

**Users Hitting Limit:**
```sql
SELECT COUNT(*) 
FROM scan_counts 
WHERE count >= 3 
  AND is_premium = false 
  AND reset_date = CURRENT_DATE;
```

**Recent Activity:**
```sql
SELECT device_id, count, is_premium, updated_at
FROM scan_counts
WHERE reset_date = CURRENT_DATE
ORDER BY updated_at DESC
LIMIT 20;
```

---

## Rollback Plan

If rate limiting causes issues in production:

### Option 1: Temporary Disable (Quick Fix)

**Comment out rate limiting in index.ts:**
```typescript
// TEMPORARILY DISABLED - rollback rate limiting
// if (!body.isPremium) {
//   const rateLimitCheck = await checkRateLimit(supabase, body.deviceId)
//   if (!rateLimitCheck.allowed) { ... }
// }
```

**Redeploy:**
```bash
supabase functions deploy analyze-card
```

### Option 2: Full Rollback (Nuclear Option)

**1. Revert code changes:**
```bash
cd /Users/austenallred/clawd/bmad-factory/projects/crispgrade/supabase
git revert HEAD~1  # Revert STORY-020 commit
```

**2. Drop database objects:**
```sql
DROP TABLE IF EXISTS public.scan_counts CASCADE;
DROP FUNCTION IF EXISTS increment_scan_count(TEXT);
DROP FUNCTION IF EXISTS cleanup_old_scan_counts();
DROP FUNCTION IF EXISTS update_updated_at_column();
```

**3. Redeploy Edge Function:**
```bash
supabase functions deploy analyze-card
```

---

## Post-Deployment Checklist

- [ ] Local testing: All 7 scenarios pass (see RATE_LIMITING.md)
- [ ] Migrations applied to production
- [ ] Edge Function deployed to production
- [ ] Production smoke test: 3 scans → limit hit
- [ ] Premium bypass verified: unlimited scans
- [ ] Logs show expected patterns
- [ ] Database queries return expected counts
- [ ] iOS client handles 429 error correctly
- [ ] Monitoring dashboard updated (if applicable)
- [ ] Documentation updated (this file)
- [ ] Code committed with message: "feat: Add server-side rate limiting (STORY-020)"
- [ ] Pull request created and reviewed
- [ ] stories-status.md updated: STORY-020 → DONE

---

## Troubleshooting

### Issue: "Function increment_scan_count does not exist"

**Cause:** Migration 002 not applied

**Fix:**
```bash
supabase db reset  # Local
# or
supabase db push   # Production
```

### Issue: "SUPABASE_SERVICE_ROLE_KEY is undefined"

**Cause:** Environment variable not set

**Fix:**
```bash
# Local: Add to .env.local
echo "SUPABASE_SERVICE_ROLE_KEY=your_service_role_key" >> .env.local

# Production: Add via Dashboard
# Settings → Edge Functions → Environment Variables
```

### Issue: Rate limit not resetting at midnight

**Cause:** Timezone mismatch (using local time instead of UTC)

**Fix:** Verify `getTodayUTC()` uses `toISOString()` (always UTC)

**Debug:**
```sql
SELECT device_id, reset_date, CURRENT_DATE 
FROM scan_counts 
WHERE device_id = 'problem-device';
```

### Issue: Count incrementing incorrectly (race conditions)

**Cause:** Not using atomic increment function

**Fix:** Verify `incrementScanCount()` calls `supabase.rpc('increment_scan_count', ...)`

**Test:**
```bash
# Send 5 concurrent requests
for i in {1..5}; do
  curl -X POST ... &
done
wait

# Check count (should be exactly 3, not 2 or 4)
```

### Issue: Premium users being rate limited

**Cause:** `isPremium` flag not checked before rate limit

**Fix:** Verify `if (!body.isPremium)` guard exists before `checkRateLimit()`

**Debug:**
```bash
supabase functions logs analyze-card | grep "Premium user"
# Should see: [analyze-card] Premium user - bypassing rate limit
```

---

## Success Criteria

✅ **Deployment is successful when:**

1. All migrations applied without errors
2. Edge Function deployed and responding
3. Free users limited to 3 scans/day
4. 4th scan returns 429 with proper error format
5. Premium users bypass rate limiting (unlimited)
6. Daily reset works (count resets at UTC midnight)
7. Concurrent requests handled correctly (no race conditions)
8. Logs show expected patterns
9. iOS client handles 429 gracefully
10. No production errors in first 24 hours

---

**Deployed By:** Amelia (dev:subagent:8a665054)  
**Deployment Date:** 2026-02-28  
**Story:** STORY-020 (Server-Side Rate Limiting)
