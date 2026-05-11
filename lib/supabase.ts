import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
})

export type User = {
  id: string; oab_number: string; password_hash: string
  full_name: string | null; is_admin: boolean; created_at: string
}

export type Session = {
  id: string; user_id: string; station_number: number
  started_at: string; ended_at: string | null
  is_active: boolean; last_heartbeat: string; ended_by_admin: boolean
}

export type ActiveSession = {
  session_id: string; station_number: number; started_at: string
  last_heartbeat: string; is_active: boolean; user_id: string
  oab_number: string; full_name: string | null; elapsed_seconds: number
}
