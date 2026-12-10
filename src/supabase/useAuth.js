import { useEffect, useState } from 'react'
import { isCloudConfigured } from './config'
import { watchUser } from './auth'

// React hook: who is logged in right now?
// ready is false until Supabase has checked for a saved login, so the app can
// show "Loading…" instead of flashing the guest view.
export function useAuth() {
  const [state, setState] = useState({
    user: null,
    ready: !isCloudConfigured,
  })

  useEffect(() => {
    if (!isCloudConfigured) return
    return watchUser((user) => setState({ user, ready: true }))
  }, [])

  return { ...state, cloudEnabled: isCloudConfigured }
}
