# Supabase Migrations

This directory contains SQL migrations for the CrispGrade database schema.

## Running Migrations

### Prerequisites

1. Supabase CLI installed: `npm install -g supabase`
2. Supabase project initialized: `supabase init` (already done)
3. Local Supabase running: `supabase start` (for local dev)

### Apply Migrations

**Local Development:**
```bash
# Start local Supabase (if not already running)
supabase start

# Apply all migrations
supabase db reset
```

**Production:**
```bash
# Link to production project
supabase link --project-ref YOUR_PROJECT_REF

# Apply migrations to production
supabase db push
```

## Migration Files

### 001_create_scan_counts.sql
Creates the `scan_counts` table for tracking daily scan usage per device.

**Schema:**
- `device_id` (TEXT, PRIMARY KEY) - Device UUID from iOS client
- `count` (INTEGER) - Number of scans today
- `reset_date` (DATE) - Date when count was last reset (UTC)
- `is_premium` (BOOLEAN) - Premium status cached from client
- `created_at` (TIMESTAMP) - First scan timestamp
- `updated_at` (TIMESTAMP) - Last scan timestamp (auto-updated)

**Indexes:**
- `idx_scan_counts_reset_date` - For cleanup queries
- `idx_scan_counts_is_premium` - For premium status filtering

### 002_increment_scan_count.sql
Creates the `increment_scan_count()` function for atomic count increments.

**Usage:**
```sql
SELECT increment_scan_count('device-uuid-here');
```

**Purpose:** Prevents race conditions when multiple requests arrive simultaneously.

### 003_cleanup_old_scan_counts.sql
Creates the `cleanup_old_scan_counts()` function for maintenance.

**Usage:**
```sql
-- Delete records older than 90 days
SELECT cleanup_old_scan_counts();
```

**Schedule:** Run manually or via cron job (weekly/monthly).

## Verification

After applying migrations, verify with:

```sql
-- Check table exists
SELECT * FROM public.scan_counts LIMIT 1;

-- Check function exists
SELECT routine_name FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name LIKE '%scan_count%';

-- Test increment function
INSERT INTO public.scan_counts (device_id, count, reset_date) 
VALUES ('test-device', 0, CURRENT_DATE);

SELECT increment_scan_count('test-device');

SELECT * FROM public.scan_counts WHERE device_id = 'test-device';
-- Should show count = 1
```

## Rollback

If you need to rollback migrations:

```sql
-- Drop functions
DROP FUNCTION IF EXISTS increment_scan_count(TEXT);
DROP FUNCTION IF EXISTS cleanup_old_scan_counts();
DROP FUNCTION IF EXISTS update_updated_at_column();

-- Drop table
DROP TABLE IF EXISTS public.scan_counts;
```

## Notes

- All migrations use UTC timezone for consistency
- RLS is enabled but Edge Functions use service role (bypass RLS)
- `updated_at` column auto-updates via trigger
- Atomic increment prevents race conditions in concurrent requests
