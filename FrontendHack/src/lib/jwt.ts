// Reads the `exp` claim from a JWT payload. No signature check: that's the server's job.
// It is used only to log out proactively, because this backend answers an expired token
// with a 500 (its JWT filter throws) instead of a clean 401.
export function decodeExp(jwt: string | null | undefined): number | null {
  if (!jwt) return null;
  try {
    const part = jwt.split('.')[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64.padEnd(Math.ceil(b64.length / 4) * 4, '=');
    const exp = JSON.parse(atob(padded))?.exp;
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
}
