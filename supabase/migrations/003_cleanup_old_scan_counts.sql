-- Migration: 003_cleanup_old_scan_counts
-- Purpose: Cleanup function to prevent table bloat (optional maintenance)
-- Story: STORY-020 (Server-Side Rate Limiting)
-- Created: 2026-02-28

-- Function: Delete scan count records older than 90 days
-- Run manually or via scheduled job to prevent table bloat
-- Returns number of deleted records

CREATE OR REPLACE FUNCTION cleanup_old_scan_counts()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM public.scan_counts
    WHERE reset_date < CURRENT_DATE - INTERVAL '90 days';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RAISE NOTICE 'Deleted % old scan count records', deleted_count;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION cleanup_old_scan_counts IS 'Deletes scan count records older than 90 days to prevent table bloat (run manually or via cron)';

-- Example usage (uncomment to run cleanup):
-- SELECT cleanup_old_scan_counts();
