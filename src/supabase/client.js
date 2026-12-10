import { config } from './config'

// The single Supabase connection for the whole app. The library is only
// downloaded when accounts are configured, so guest-only sites stay small.
let clientPromise = null

export function getSupabase() {
  if (!config.ok) {
    return Promise.reject(new Error('Supabase is not configured'))
  }
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(config.url, config.key, {
        auth: { persistSession: true, autoRefreshToken: true },
      })
    )
  }
  return clientPromise
}
