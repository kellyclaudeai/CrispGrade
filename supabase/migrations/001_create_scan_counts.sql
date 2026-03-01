-- Migration: 001_create_scan_counts
-- Purpose: Track daily scan usage per device for rate limiting
-- Story: STORY-020 (Server-Side Rate Limiting)
-- Created: 2026-02-28

-- Table: scan_counts
-- Tracks daily scan usage per device for freemium enforcement (3 scans/day)

CREATE TABLE IF NOT EXISTS public.scan_counts (
    device_id TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0,
    reset_date DATE NOT NULL DEFAULT CURRENT_DATE,
    is_premium BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for cleanup queries and date filtering
CREATE INDEX idx_scan_counts_reset_date ON public.scan_counts(reset_date);

-- Index for premium status queries
CREATE INDEX idx_scan_counts_is_premium ON public.scan_counts(is_premium);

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

-- Trigger: Update updated_at on every row update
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
COMMENT ON COLUMN public.scan_counts.created_at IS 'First scan timestamp from this device';
COMMENT ON COLUMN public.scan_counts.updated_at IS 'Last scan timestamp (auto-updated)';
