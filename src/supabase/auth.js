import { getSupabase } from './client'
import { friendlyAuthError } from './errors'

// Sign up, log in, log out. Every function returns plain results with a
// friendly `error` message instead of throwing, so screens stay simple.

function cleanEmail(email) {
  return String(email ?? '').trim().toLowerCase()
}

// Returns { status: 'signed-in' | 'confirm-email' } or { error }.
export async function signUp(email, password) {
  try {
    const supabase = await getSupabase()
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail(email),
      password,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) return { error: friendlyAuthError(error) }
    // With email confirmation on, Supabase doesn't say "already exists" (so
    // nobody can probe which emails have accounts). It returns a user with no
    // identities instead.
    if (data.user && data.user.identities?.length === 0) {
      return { error: friendlyAuthError({ code: 'email_exists' }) }
    }
    return { status: data.session ? 'signed-in' : 'confirm-email' }
  } catch (error) {
    return { error: friendlyAuthError(error) }
  }
}

// Returns { user } or { error }.
export async function logIn(email, password) {
  try {
    const supabase = await getSupabase()
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail(email),
      password,
    })
    if (error) return { error: friendlyAuthError(error) }
    return { user: data.user }
  } catch (error) {
    return { error: friendlyAuthError(error) }
  }
}

// Returns {} or { error }.
export async function logOut() {
  try {
    const supabase = await getSupabase()
    const { error } = await supabase.auth.signOut()
    if (error) return { error: friendlyAuthError(error) }
    return {}
  } catch (error) {
    return { error: friendlyAuthError(error) }
  }
}

// Calls `callback(user or null)` now and whenever someone logs in or out.
// Returns a function that stops listening.
export function watchUser(callback) {
  let stop = () => {}
  let cancelled = false
  getSupabase()
    .then((supabase) => {
      if (cancelled) return
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        callback(session?.user ?? null)
      })
      stop = () => data.subscription.unsubscribe()
    })
    .catch(() => callback(null))
  return () => {
    cancelled = true
    stop()
  }
}
