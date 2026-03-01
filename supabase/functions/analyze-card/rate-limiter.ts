// rate-limiter.ts
// Purpose: Server-side rate limiting for freemium enforcement
// Story: STORY-020 (Server-Side Rate Limiting)
// Created: 2026-02-28

import { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.39.0"

// Constants
export const MAX_FREE_SCANS_PER_DAY = 3

// MARK: - Types

export interface RateLimitCheck {
  allowed: boolean
  currentCount: number
  resetTime: string
  isNewDevice?: boolean
}

export interface RateLimitError {
  error: "rate_limit_exceeded"
  message: string
  resetTime: string
  currentCount: number
  maxScans: number
  upgradeUrl: string
}

// MARK: - Rate Limiting Logic

/**
 * Check if a device has exceeded their daily scan limit
 * @param supabase Supabase client (must use service role for full access)
 * @param deviceId Device UUID from iOS client
 * @returns RateLimitCheck object with allowed status and reset time
 */
export async function checkRateLimit(
  supabase: SupabaseClient,
  deviceId: string
): Promise<RateLimitCheck> {
  const today = getTodayUTC()

  try {
    // Fetch scan count record for this device
    const { data, error } = await supabase
      .from('scan_counts')
      .select('*')
      .eq('device_id', deviceId)
      .single()

    if (error && error.code !== 'PGRST116') {
      // PGRST116 = not found (expected on first scan from new device)
      console.error('[rate-limit] Error fetching scan count:', error)
      throw new Error('Database error fetching scan count')
    }

    // First scan from this device - allow it
    if (!data) {
      console.log(`[rate-limit] New device detected: ${deviceId}, allowing scan`)
      return {
        allowed: true,
        currentCount: 0,
        resetTime: getNextMidnightUTC(),
        isNewDevice: true
      }
    }

    // Check if reset is needed (new day has started)
    if (data.reset_date !== today) {
      console.log(`[rate-limit] New day detected for device ${deviceId}, resetting count`)
      
      // Reset count for new day
      const { error: updateError } = await supabase
        .from('scan_counts')
        .update({
          count: 0,
          reset_date: today
        })
        .eq('device_id', deviceId)

      if (updateError) {
        console.error('[rate-limit] Error resetting count:', updateError)
        // Continue anyway - better to allow the scan than block user due to DB error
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

    // Limit not exceeded - allow scan
    console.log(`[rate-limit] Scan allowed: ${data.count}/${MAX_FREE_SCANS_PER_DAY} for device ${deviceId}`)
    return {
      allowed: true,
      currentCount: data.count,
      resetTime: getNextMidnightUTC()
    }

  } catch (error) {
    console.error('[rate-limit] Unexpected error in checkRateLimit:', error)
    // Fail open - if rate limiting is broken, don't block users
    // Log error for monitoring but allow the scan
    return {
      allowed: true,
      currentCount: 0,
      resetTime: getNextMidnightUTC()
    }
  }
}

/**
 * Increment scan count after successful analysis
 * Uses atomic increment to prevent race conditions in concurrent requests
 * @param supabase Supabase client (must use service role)
 * @param deviceId Device UUID from iOS client
 * @param isPremium Premium status from client
 */
export async function incrementScanCount(
  supabase: SupabaseClient,
  deviceId: string,
  isPremium: boolean
): Promise<void> {
  const today = getTodayUTC()

  try {
    // First, upsert the record to ensure it exists
    const { error: upsertError } = await supabase
      .from('scan_counts')
      .upsert({
        device_id: deviceId,
        count: 0, // Will be incremented below
        reset_date: today,
        is_premium: isPremium
      }, {
        onConflict: 'device_id',
        ignoreDuplicates: false
      })

    if (upsertError) {
      console.error('[rate-limit] Error upserting scan count:', upsertError)
      // Continue to increment anyway
    }

    // Use atomic increment function to prevent race conditions
    const { data, error: incrementError } = await supabase
      .rpc('increment_scan_count', {
        device_uuid: deviceId
      })

    if (incrementError) {
      console.error('[rate-limit] Error incrementing count:', incrementError)
      throw incrementError
    }

    console.log(`[rate-limit] Scan count incremented to ${data} for device ${deviceId}`)

  } catch (error) {
    console.error('[rate-limit] Unexpected error in incrementScanCount:', error)
    // Don't throw - we already completed the analysis, just log the error
    // This prevents the user from getting an error after successful scan
  }
}

// MARK: - Helper Functions

/**
 * Get today's date in UTC (YYYY-MM-DD format)
 * Always use UTC to ensure consistent reset times globally
 */
function getTodayUTC(): string {
  const now = new Date()
  return now.toISOString().split('T')[0] // YYYY-MM-DD
}

/**
 * Get next UTC midnight timestamp (when daily limit resets)
 * Returns ISO 8601 string for easy parsing by client
 */
export function getNextMidnightUTC(): string {
  const now = new Date()
  const tomorrow = new Date(now)
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  tomorrow.setUTCHours(0, 0, 0, 0)
  return tomorrow.toISOString()
}

/**
 * Format rate limit error response
 * @param resetTime ISO timestamp when limit resets
 * @param currentCount Current scan count
 * @returns Rate limit error object for JSON response
 */
export function formatRateLimitError(resetTime: string, currentCount: number): RateLimitError {
  const resetDate = new Date(resetTime)
  const resetTimeFormatted = resetDate.toLocaleTimeString('en-US', { 
    timeZone: 'UTC',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short'
  })

  return {
    error: "rate_limit_exceeded",
    message: `Daily scan limit reached (${currentCount}/${MAX_FREE_SCANS_PER_DAY} scans). Resets at ${resetTimeFormatted}. Upgrade to premium for unlimited scans.`,
    resetTime,
    currentCount,
    maxScans: MAX_FREE_SCANS_PER_DAY,
    upgradeUrl: "crispgrade://paywall"
  }
}
