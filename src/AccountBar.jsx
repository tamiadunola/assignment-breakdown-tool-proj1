// The strip at the top that says where your work is saved, with log in / out.
// saveState: 'idle' | 'loading' | 'saving' | 'saved' | 'error'
function AccountBar({ user, ready, onLogIn, onSignUp, onLogOut, saveState = 'idle' }) {
  if (!ready) {
    return (
      <div className="account-bar" aria-live="polite">
        <span className="account-status">Checking your login…</span>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="account-bar">
        <span className="account-status">
          <strong>Guest</strong> · saved in this browser only
        </span>
        <div className="account-actions">
          <button type="button" className="secondary" onClick={onLogIn}>
            Log in
          </button>
          <button type="button" onClick={onSignUp}>
            Sign up
          </button>
        </div>
      </div>
    )
  }

  const saveText = {
    idle: 'Saved to your account',
    saved: 'Saved to your account ✓',
    loading: 'Loading your assignments…',
    saving: 'Saving…',
    error: 'Not saved',
  }[saveState]

  return (
    <div className="account-bar">
      <span className="account-status">
        <strong className="account-email">{user.email}</strong>
        <span
          className={saveState === 'error' ? 'save-state error' : 'save-state'}
          aria-live="polite"
        >
          {saveText}
        </span>
      </span>
      <div className="account-actions">
        <button type="button" className="secondary" onClick={onLogOut}>
          Log out
        </button>
      </div>
    </div>
  )
}

export default AccountBar
