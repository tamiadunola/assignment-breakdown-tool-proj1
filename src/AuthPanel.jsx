import { useState } from 'react'
import { logIn, signUp } from './supabase/auth'

const MIN_PASSWORD = 8

// The log in / sign up form.
function AuthPanel({ onClose, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode) // login | signup
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmSentTo, setConfirmSentTo] = useState('')

  function switchMode(next) {
    setMode(next)
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.')
      return
    }
    if (mode === 'signup' && password.length < MIN_PASSWORD) {
      setError(`Please use a password of at least ${MIN_PASSWORD} characters.`)
      return
    }
    if (password === '') {
      setError('Please enter your password.')
      return
    }

    setBusy(true)
    const result =
      mode === 'signup' ? await signUp(email, password) : await logIn(email, password)
    setBusy(false)

    if (result.error) {
      setError(result.error)
    } else if (result.status === 'confirm-email') {
      setConfirmSentTo(email.trim())
      setPassword('')
    } else {
      onClose() // logged in: the app switches to cloud saving by itself
    }
  }

  if (confirmSentTo) {
    return (
      <section className="auth-panel" aria-label="Check your email">
        <h2>Check your email</h2>
        <p>
          We sent a confirmation link to <strong>{confirmSentTo}</strong>. Click it,
          then come back and log in.
        </p>
        <div className="auth-actions">
          <button
            type="button"
            onClick={() => {
              setConfirmSentTo('')
              switchMode('login')
            }}
          >
            Go to log in
          </button>
          <button type="button" className="secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </section>
    )
  }

  const isSignup = mode === 'signup'

  return (
    <section className="auth-panel" aria-label={isSignup ? 'Sign up' : 'Log in'}>
      <div className="auth-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={!isSignup}
          className={!isSignup ? 'auth-tab active' : 'auth-tab'}
          onClick={() => switchMode('login')}
        >
          Log in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isSignup}
          className={isSignup ? 'auth-tab active' : 'auth-tab'}
          onClick={() => switchMode('signup')}
        >
          Sign up
        </button>
      </div>

      <p className="auth-intro">
        {isSignup
          ? 'Create an account to save your assignments online and see them on any device.'
          : 'Log in to see the assignments saved in your account.'}
      </p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <div className="password-row">
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby={isSignup ? 'password-hint' : undefined}
            />
            <button
              type="button"
              className="secondary"
              onClick={() => setShowPassword((s) => !s)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          {isSignup && (
            <span id="password-hint" className="field-hint">
              At least {MIN_PASSWORD} characters.
            </span>
          )}
        </label>

        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}

        <div className="auth-actions">
          <button type="submit" disabled={busy}>
            {busy ? 'Please wait…' : isSignup ? 'Create account' : 'Log in'}
          </button>
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  )
}

export default AuthPanel
