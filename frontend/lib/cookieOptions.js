/**
 * Cookie options for auth tokens. Use secure only when the page is served over HTTPS,
 * so cookies are actually stored when deployed on HTTP (e.g. dev/staging server).
 * Browsers reject Secure cookies on non-HTTPS origins.
 */
export function getAuthCookieOptions(overrides = {}) {
  const isSecure =
    typeof window !== 'undefined' && window.location?.protocol === 'https:';
  return {
    expires: 1,
    secure: isSecure,
    sameSite: 'strict',
    path: '/',
    ...overrides,
  };
}

export function getRefreshCookieOptions(overrides = {}) {
  return getAuthCookieOptions({ expires: 7, ...overrides });
}
