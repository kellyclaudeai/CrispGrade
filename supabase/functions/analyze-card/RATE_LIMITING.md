# Rate Limiting Documentation

Server-side rate limiting implementation for CrispGrade freemium enforcement.

## Overview

**Goal:** Enforce 3 scans/day limit for free users, with premium users having unlimited access.

**Implementation:** 
- Postgres table tracks scan counts per device
- Edge Function checks/increments count before/after analysis
- UTC midnight reset (no cron job needed)
- Atomic increments prevent race conditions

## Architecture

### Flow Diagram

```
iOS Client Request
    ↓
Edge Function (analyze-card)
    ↓
[1] Validate request body
    ↓
[2] Check isPremium
    ↓ (if free user)
[3] checkRateLimit() → Query scan_counts table
    ↓
[4] Limit exceeded? → Return 429 error
    ↓ (if allowed)
[5] Process analysis (OpenAI Vision)
    ↓
[6] incrementScanCount() → Atomic DB increment
    ↓
Return 200 success
```

### Database Schema

**Table:** `scan_counts`

| Column | Type | Description |
|--------|------|-------------|
| device_id | TEXT (PK) | Device UUID (iOS client) |
| count | INTEGER | Daily scan count |
| reset_date | DATE | Last reset date (UTC) |
| is_premium | BOOLEAN | Premium status cache |
| created_at | TIMESTAMP | First scan timestamp |
| updated_at | TIMESTAMP | Last scan timestamp |

**Function:** `increment_scan_count(device_uuid TEXT)`
- Atomically increments count for thread-safety
- Returns new count after increment

## API Response Format

### Rate Limit Exceeded (429)

```json
{
  "error": "rate_limit_exceeded",
  "message": "Daily scan limit reached (3/3 scans). Resets at 12:00 AM UTC. Upgrade to premium for unlimited scans.",
  "resetTime": "2026-02-29T00:00:00.000Z",
  "currentCount": 3,
  "maxScans": 3,
  "upgradeUrl": "crispgrade://paywall"
}
```

**iOS Client Handling:**
- Display error message with upgrade CTA
- Show countdown to reset time
- Deep link to paywall via `upgradeUrl`

## Testing Scenarios

### Scenario 1: New Device (First Scan)

**Request:**
```json
{
  "deviceId": "new-device-uuid",
  "isPremium": false,
  "imageUrl": "...",
  "cardType": "pokemon"
}
```

**Expected:**
- ✅ 200 OK
- Scan processed successfully
- `scan_counts` record created with count=1

**SQL Verification:**
```sql
SELECT * FROM scan_counts WHERE device_id = 'new-device-uuid';
-- Expected: count=1, reset_date=today
```

---

### Scenario 2: Free User - 3 Scans

**Requests:** Send 3 POST requests with same deviceId

**Expected:**
- ✅ Request 1: 200 OK (count=1)
- ✅ Request 2: 200 OK (count=2)
- ✅ Request 3: 200 OK (count=3)

**SQL Verification:**
```sql
SELECT * FROM scan_counts WHERE device_id = 'test-device';
-- Expected: count=3
```

---

### Scenario 3: Free User - 4th Scan (Limit Exceeded)

**Request:** Send 4th POST request

**Expected:**
- ❌ 429 Too Many Requests
- Response includes resetTime and upgradeUrl
- No analysis performed (save API costs)

**Response:**
```json
{
  "error": "rate_limit_exceeded",
  "message": "Daily scan limit reached (3/3 scans). Resets at 12:00 AM UTC...",
  "resetTime": "2026-02-29T00:00:00.000Z",
  "currentCount": 3,
  "maxScans": 3,
  "upgradeUrl": "crispgrade://paywall"
}
```

---

### Scenario 4: Premium User - Unlimited Scans

**Request:** Send 10 POST requests with `isPremium: true`

**Expected:**
- ✅ All 10 requests: 200 OK
- No rate limit checks performed
- No scan count incremented

**Logs:**
```
[analyze-card] Premium user - bypassing rate limit
```

---

### Scenario 5: Daily Reset (UTC Midnight)

**Setup:**
1. Set `reset_date` to yesterday in database:
```sql
UPDATE scan_counts 
SET reset_date = CURRENT_DATE - INTERVAL '1 day', count = 3
WHERE device_id = 'test-device';
```

2. Send POST request

**Expected:**
- ✅ 200 OK
- Count automatically resets to 0, then incremented to 1
- `reset_date` updated to today

**SQL Verification:**
```sql
SELECT * FROM scan_counts WHERE device_id = 'test-device';
-- Expected: count=1, reset_date=today
```

---

### Scenario 6: Concurrent Requests (Race Condition Test)

**Setup:** Send 5 simultaneous requests using same deviceId

**Expected:**
- ✅ Requests 1-3: 200 OK (count increments to 3)
- ❌ Requests 4-5: 429 Too Many Requests

**Critical:** Count must be exactly 3 (not 2 or 4) due to atomic increment

**SQL Verification:**
```sql
SELECT * FROM scan_counts WHERE device_id = 'concurrent-test';
-- Expected: count=3 (atomic increment prevents race conditions)
```

**Test Script:**
```bash
# Send 5 concurrent requests
for i in {1..5}; do
  curl -X POST https://YOUR_PROJECT.supabase.co/functions/v1/analyze-card \
    -H "Authorization: Bearer $ANON_KEY" \
    -H "Content-Type: application/json" \
    -d '{"deviceId":"concurrent-test","isPremium":false,"imageUrl":"...","cardType":"pokemon"}' &
done
wait
```

---

### Scenario 7: Premium Upgrade Mid-Day

**Setup:**
1. User scans 2 cards as free user (count=2)
2. User upgrades to premium
3. User scans 10 more cards with `isPremium: true`

**Expected:**
- ✅ All scans succeed (premium bypasses rate limit)
- Count remains at 2 (no further increments for premium users)

**Note:** Client is responsible for setting `isPremium` flag based on StoreKit receipt validation (STORY-025).

---

## Edge Cases

### 1. Clock Skew (Device vs Server)
**Scenario:** Device clock is wrong  
**Mitigation:** Server uses UTC for all reset logic (client clock irrelevant)

### 2. Device ID Collision
**Scenario:** Two devices with same UUID (extremely unlikely)  
**Mitigation:** UUID collision probability is ~1 in 10^36 (negligible)

### 3. Premium Flag Manipulation
**Scenario:** Malicious user sets `isPremium: true` in request  
**Mitigation:** (Future) Validate StoreKit receipt server-side (STORY-025)

### 4. Negative Count
**Scenario:** Bug causes count to go negative  
**Mitigation:** Daily reset will fix on next scan (count resets to 0)

### 5. Database Down
**Scenario:** Supabase is unavailable  
**Mitigation:** Rate limiter "fails open" (allows scan but logs error)

### 6. Increment Error After Analysis
**Scenario:** Analysis succeeds but count increment fails  
**Mitigation:** User gets successful scan (better UX than blocking after work done)

---

## Monitoring & Analytics

### Key Metrics

**Daily Active Devices:**
```sql
SELECT COUNT(DISTINCT device_id) 
FROM scan_counts 
WHERE reset_date = CURRENT_DATE;
```

**Free Users Hitting Limit:**
```sql
SELECT COUNT(*) 
FROM scan_counts 
WHERE count >= 3 
  AND is_premium = false 
  AND reset_date = CURRENT_DATE;
```

**Conversion Opportunities:**
```sql
-- Free users who hit limit today (prime candidates for upgrade)
SELECT device_id, count, updated_at
FROM scan_counts
WHERE count >= 3 
  AND is_premium = false 
  AND reset_date = CURRENT_DATE
ORDER BY updated_at DESC;
```

**Average Scans Per Free User:**
```sql
SELECT AVG(count) 
FROM scan_counts 
WHERE is_premium = false 
  AND reset_date = CURRENT_DATE;
```

### Logs to Monitor

**Normal Flow:**
```
[rate-limit] New device detected: abc-123, allowing scan
[rate-limit] Scan allowed: 0/3 for device abc-123
[rate-limit] Scan count incremented to 1 for device abc-123
```

**Limit Exceeded:**
```
[rate-limit] Limit exceeded: 3/3 for device abc-123
[analyze-card] Rate limit exceeded for device abc-123
```

**Daily Reset:**
```
[rate-limit] New day detected for device abc-123, resetting count
```

**Errors to Alert On:**
```
[rate-limit] Error fetching scan count: <error>
[rate-limit] Error incrementing count: <error>
```

---

## Security Considerations

### Current State

1. ✅ **Server-Side Enforcement:** Client can't bypass limit by modifying app
2. ✅ **Atomic Increments:** Race conditions prevented
3. ✅ **UTC Reset Logic:** Consistent globally
4. ⚠️ **Premium Validation:** Client-provided flag (not verified)

### Future Enhancements (Post-Launch)

1. **StoreKit Receipt Validation:**
   - Validate `isPremium` flag against Apple StoreKit receipts
   - Store validation in `scan_counts.is_premium` column
   - Blocks premium flag manipulation

2. **IP-Based Rate Limiting:**
   - Track suspicious patterns (same IP, different deviceIds)
   - Block device ID rotation attacks

3. **Abuse Detection:**
   - Alert on >10 device IDs from same IP in 24h
   - Temporary IP bans for egregious abuse

---

## Performance Considerations

### Database Load

**Read Queries:** 1 per scan (SELECT from scan_counts)  
**Write Queries:** 1-2 per scan (UPSERT + INCREMENT)  
**Index Usage:** device_id (PRIMARY KEY) ensures fast lookups

**Expected Load (1000 scans/day):**
- 1000 reads
- 1000-2000 writes
- Negligible for Postgres (handles 10k+ QPS)

### Optimization

**Current:**
- Primary key index on device_id (O(log n) lookup)
- Atomic increment (single query, no round-trip)

**Future (if needed):**
- Add Redis cache for hot devices (reduce DB reads)
- Batch cleanup job (delete old records weekly)

---

## Maintenance

### Weekly Cleanup (Optional)

Delete records older than 90 days to prevent table bloat:

```sql
SELECT cleanup_old_scan_counts();
-- Returns: number of deleted records
```

**Recommended Schedule:** Every Sunday at 2 AM UTC (via cron or scheduled job)

### Manual Reset (Emergency)

If you need to reset a user's count manually:

```sql
-- Reset count for specific device
UPDATE scan_counts 
SET count = 0, reset_date = CURRENT_DATE
WHERE device_id = 'device-uuid-here';
```

### Grant Premium (Support)

To manually grant premium status:

```sql
-- Mark device as premium
UPDATE scan_counts 
SET is_premium = true
WHERE device_id = 'device-uuid-here';
```

**Note:** This only affects rate limiting. Actual premium features require StoreKit receipt (STORY-025).

---

## FAQ

### Q: What happens if user deletes and reinstalls the app?

A: New device UUID generated → fresh 3 scans/day. This is acceptable abuse vector (requires user effort).

### Q: What happens at exactly UTC midnight?

A: First scan after midnight triggers reset. No cron job needed.

### Q: Can premium users see their scan count?

A: No, premium users bypass rate limiting entirely (no count tracked).

### Q: What if Supabase is down?

A: Rate limiter "fails open" (allows scan) to avoid blocking users. Error logged for monitoring.

### Q: How do I test rate limiting locally?

A: 
1. Start Supabase: `supabase start`
2. Apply migrations: `supabase db reset`
3. Run Edge Function locally: `supabase functions serve analyze-card`
4. Send test requests with curl (see Scenario 6 above)

---

## Implementation Checklist

- [x] SQL migration: `scan_counts` table
- [x] SQL function: `increment_scan_count()`
- [x] TypeScript module: `rate-limiter.ts`
- [x] Edge Function integration: `index.ts` updates
- [x] Premium bypass logic
- [x] UTC midnight reset logic
- [x] 429 error response format
- [x] Atomic increment (race condition prevention)
- [x] Logging for monitoring
- [ ] Manual testing (all 7 scenarios)
- [ ] Production deployment
- [ ] Monitoring dashboard setup

---

## Related Stories

- **STORY-018:** Supabase Edge Function Scaffold (dependency)
- **STORY-019:** OpenAI Integration (next step)
- **STORY-025:** SubscriptionService (StoreKit receipt validation)

---

**Last Updated:** 2026-02-28  
**Author:** Amelia (dev:subagent:8a665054)
