import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

const authOptions = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
}

export function createSupabaseClient(fetchImplementation) {
  if (!supabaseConfigured) return null

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: authOptions,
    ...(fetchImplementation ? { global: { fetch: fetchImplementation } } : {}),
  })
}
