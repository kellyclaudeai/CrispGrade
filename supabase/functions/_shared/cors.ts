// CORS headers for Supabase Edge Functions
// Allows requests from iOS app and web clients

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
