// Turns Supabase's technical errors into messages a person can act on.

const AUTH_MESSAGES = {
  invalid_credentials: 'That email and password don’t match. Check them and try again.',
  email_exists: 'An account with this email already exists. Try logging in instead.',
  user_already_exists: 'An account with this email already exists. Try logging in instead.',
  weak_password: 'That password is too weak. Use at least 8 characters, mixing letters and numbers.',
  email_not_confirmed: 'Please confirm your email first. Check your inbox for the link, then log in.',
  email_address_invalid: 'That doesn’t look like a valid email address.',
  validation_failed: 'Please check your email and password and try again.',
  over_email_send_rate_limit: 'Too many emails sent recently. Please wait a few minutes and try again.',
  over_request_rate_limit: 'Too many attempts. Please wait a minute and try again.',
  signup_disabled: 'New sign-ups are turned off for this app right now.',
  email_provider_disabled: 'Email sign-in is turned off for this app right now.',
  user_banned: 'This account has been blocked.',
}

export const OFFLINE_MESSAGE =
  'Can’t reach the server. Check your internet connection and try again.'

function isNetworkError(error) {
  return (
    error?.name === 'AuthRetryableFetchError' ||
    error?.status === 0 ||
    /failed to fetch|networkerror|network request failed|load failed/i.test(
      error?.message ?? ''
    )
  )
}

export function friendlyAuthError(error) {
  if (!error) return ''
  if (isNetworkError(error)) return OFFLINE_MESSAGE
  if (error.code && AUTH_MESSAGES[error.code]) return AUTH_MESSAGES[error.code]
  // Older servers send no code, only a message.
  const message = error.message ?? ''
  if (/invalid login credentials/i.test(message)) return AUTH_MESSAGES.invalid_credentials
  if (/already (been )?registered|already exists/i.test(message)) return AUTH_MESSAGES.email_exists
  if (/password should be|weak password/i.test(message)) return AUTH_MESSAGES.weak_password
  if (/email not confirmed/i.test(message)) return AUTH_MESSAGES.email_not_confirmed
  if (/rate limit/i.test(message)) return AUTH_MESSAGES.over_request_rate_limit
  return 'Something went wrong. Please try again.'
}

// Errors while loading or saving assignments.
export function friendlyDataError(error) {
  if (isNetworkError(error)) return OFFLINE_MESSAGE
  if (error?.code === 'PGRST301' || /jwt|token/i.test(error?.message ?? '')) {
    return 'Your login has expired. Please log out and log in again.'
  }
  return 'The server had a problem. Please try again in a moment.'
}
