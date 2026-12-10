// Reads the two public Supabase settings from the environment (.env.local on
// your computer, Project Settings > Environment Variables on Vercel).
// No network here, so it's safe to import anywhere, including tests.

// Decides whether cloud accounts can be used, and refuses keys that must
// never be in a website. Returns { ok, url, key, problem }.
export function checkConfig(url, key) {
  const cleanUrl = (url ?? '').trim()
  const cleanKey = (key ?? '').trim()

  if (cleanUrl === '' || cleanKey === '') {
    return { ok: false, problem: 'missing' }
  }
  if (!/^https?:\/\/\S+$/.test(cleanUrl)) {
    return { ok: false, problem: 'bad-url' }
  }
  if (isSecretKey(cleanKey)) {
    return { ok: false, problem: 'secret-key' }
  }
  // Supabase wants just the address, like https://abc.supabase.co. People
  // often copy a longer link (…/rest/v1/ or a dashboard page), which makes
  // every request fail with "Invalid path", so keep only the start.
  let origin
  try {
    origin = new URL(cleanUrl).origin
  } catch {
    return { ok: false, problem: 'bad-url' }
  }
  return { ok: true, url: origin, key: cleanKey }
}

// True for keys that bypass Row Level Security: new-style "sb_secret_..."
// keys, and old-style JWT keys whose role is "service_role".
export function isSecretKey(key) {
  if (key.startsWith('sb_secret_')) return true
  const parts = key.split('.')
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
      return payload.role === 'service_role'
    } catch {
      return false
    }
  }
  return false
}

export const config = checkConfig(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)

if (config.problem === 'secret-key') {
  console.error(
    'VITE_SUPABASE_PUBLISHABLE_KEY looks like a secret (service role) key. ' +
      'Never put that key in a website. Use the publishable (anon) key instead. ' +
      'Accounts are switched off until this is fixed.'
  )
}

export const isCloudConfigured = config.ok
