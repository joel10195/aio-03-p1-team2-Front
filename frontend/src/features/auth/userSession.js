const keyFor = (baseUrl) => `notecam:user-session:v1:${baseUrl}`

// Same-tab reload only; passwords and refresh tokens are never stored.
export function clearUserSession(baseUrl) {
  try {
    window.sessionStorage.removeItem(keyFor(baseUrl))
  } catch {
    /* Memory-only login remains available. */
  }
}

export function readUserSession(baseUrl) {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(keyFor(baseUrl)) || 'null')
    if (
      typeof value?.accessToken === 'string' &&
      value.accessToken &&
      Number.isFinite(value.expiresAt) &&
      value.expiresAt > Date.now()
    )
      return value
  } catch {
    /* Invalid or unavailable storage is treated as signed out. */
  }
  clearUserSession(baseUrl)
  return null
}

export function saveUserSession(baseUrl, tokens) {
  const seconds = Number(tokens.expires_in)
  if (!Number.isFinite(seconds) || seconds <= 0) {
    clearUserSession(baseUrl)
    return null
  }
  const expiresAt = Date.now() + seconds * 1000
  try {
    window.sessionStorage.setItem(
      keyFor(baseUrl),
      JSON.stringify({ accessToken: tokens.access_token, expiresAt }),
    )
  } catch {
    /* Storage can be disabled by the browser. */
  }
  return expiresAt
}
