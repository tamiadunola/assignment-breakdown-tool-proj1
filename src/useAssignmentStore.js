import { useCallback, useEffect, useRef, useState } from 'react'
import { parseSavedAssignments, diffAssignments, hasChanges } from './rules'
import { loadCloudAssignments, saveCloudChanges } from './supabase/store'
import { friendlyDataError } from './supabase/errors'

const GUEST_KEY = 'assignments'
const SAVE_DELAY_MS = 400

export function readGuestAssignments() {
  return parseSavedAssignments(localStorage.getItem(GUEST_KEY))
}

// Holds the assignment list and keeps it saved in the right place:
// - signed out (guest): in this browser's storage, exactly as before
// - signed in: in the cloud, sending only what changed since the last save
//
// status: 'ready' | 'loading' | 'load-error'
// saveState: 'idle' | 'saving' | 'saved' | 'error'
export function useAssignmentStore(user, authReady) {
  const userId = user?.id ?? null
  // Who the list on screen should belong to right now.
  const who = !authReady ? 'pending' : (userId ?? 'guest')

  const [assignments, setAssignments] = useState(readGuestAssignments)
  // Whose list is actually on screen: 'guest', a user id, or null while a
  // cloud list is loading. Saving only happens when this matches `who`.
  const [owner, setOwner] = useState(who === 'guest' ? 'guest' : null)
  const [status, setStatus] = useState(who === 'guest' || who === 'pending' ? 'ready' : 'loading')
  const [saveState, setSaveState] = useState('idle')
  const [error, setError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)

  const lastSaved = useRef([]) // the cloud list as of the last successful save
  const saving = useRef(false)

  // ---- Switch lists when someone logs in or out ----
  // Done while drawing (React's recommended way to reset state when an input
  // changes), so the old person's list is never shown or saved for the new one.
  const [shownFor, setShownFor] = useState(who)
  if (shownFor !== who) {
    setShownFor(who)
    setSaveState('idle')
    setError('')
    if (who === 'guest') {
      setAssignments(readGuestAssignments())
      setOwner('guest')
      setStatus('ready')
    } else {
      setOwner(null)
      setStatus(who === 'pending' ? 'ready' : 'loading')
    }
  }

  // ---- Signed in: load the list from the cloud ----
  useEffect(() => {
    if (!userId || !authReady) return
    let cancelled = false
    loadCloudAssignments()
      .then((list) => {
        if (cancelled) return
        lastSaved.current = list
        setAssignments(list)
        setOwner(userId)
        setStatus('ready')
      })
      .catch((err) => {
        if (cancelled) return
        setError(friendlyDataError(err))
        setStatus('load-error')
      })
    return () => {
      cancelled = true
    }
  }, [userId, authReady, loadAttempt])

  // ---- Guest: save to this browser on every change ----
  useEffect(() => {
    if (owner === 'guest') {
      localStorage.setItem(GUEST_KEY, JSON.stringify(assignments))
    }
  }, [assignments, owner])

  // ---- Signed in: save changes to the cloud shortly after they happen ----
  useEffect(() => {
    if (!userId || owner !== userId || saving.current) return
    const diff = diffAssignments(lastSaved.current, assignments)
    if (!hasChanges(diff)) return

    const timer = setTimeout(async () => {
      saving.current = true
      setSaveState('saving')
      try {
        await saveCloudChanges(diff)
        lastSaved.current = assignments
        setError('')
        setSaveState('saved')
      } catch (err) {
        // Keep everything on screen. lastSaved stays as it was, so the next
        // attempt sends all the changes that haven't reached the cloud yet.
        setError(friendlyDataError(err))
        setSaveState('error')
      } finally {
        saving.current = false
        // saveState has just changed, which runs this effect again, so any
        // edits made while saving are sent next.
      }
    }, SAVE_DELAY_MS)

    return () => clearTimeout(timer)
  }, [assignments, owner, userId, saveState])

  // Warn before closing the tab while changes haven't reached the cloud.
  useEffect(() => {
    if (saveState !== 'error' && saveState !== 'saving') return
    const warn = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saveState])

  const retry = useCallback(() => {
    setError('')
    if (status === 'load-error') {
      setStatus('loading')
      setLoadAttempt((n) => n + 1)
    } else {
      setSaveState('idle') // changing saveState runs the save effect again
    }
  }, [status])

  return {
    assignments,
    setAssignments,
    status,
    saveState,
    error,
    retry,
    isCloud: Boolean(userId),
    hasUnsavedChanges: saveState === 'error' || saveState === 'saving',
  }
}
