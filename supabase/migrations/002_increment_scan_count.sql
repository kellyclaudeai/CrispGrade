-- Migration: 002_increment_scan_count
-- Purpose: Atomic increment function for scan counts (prevents race conditions)
-- Story: STORY-020 (Server-Side Rate Limiting)
-- Created: 2026-02-28

-- Function: Atomically increment scan count
-- This function ensures thread-safe count increments when multiple requests arrive simultaneously
-- Returns the new count after increment

CREATE OR REPLACE FUNCTION increment_scan_count(device_uuid TEXT)
RETURNS INTEGER AS $$
DECLARE
    new_count INTEGER;
BEGIN
    UPDATE public.scan_counts
    SET count = count + 1
    WHERE device_id = device_uuid
    RETURNING count INTO new_count;
    
    RETURN new_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION increment_scan_count IS 'Atomically increments scan count for a device (prevents race conditions in concurrent requests)';
