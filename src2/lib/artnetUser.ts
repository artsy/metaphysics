import config from "../config"
import { decryptAppSession } from "./decryptAppSession"
import { ARTNET_ENVS, ArtnetEnv } from "./artnetEnv"

// Each environment's gateway has its own APP_SESSION_SECRET
const SESSION_SECRETS: Record<ArtnetEnv, string | undefined> = {
  production: config.ARTNET_GATEWAY_SESSION_SECRET_PRODUCTION,
  staging: config.ARTNET_GATEWAY_SESSION_SECRET_STAGING,
  qa1: config.ARTNET_GATEWAY_SESSION_SECRET_QA1,
  qa2: config.ARTNET_GATEWAY_SESSION_SECRET_QA2,
  dev1: config.ARTNET_GATEWAY_SESSION_SECRET_DEV1,
  // Same gateway as dev1
  dev1Internal: config.ARTNET_GATEWAY_SESSION_SECRET_DEV1,
  local: config.ARTNET_GATEWAY_SESSION_SECRET_LOCAL,
}

export function parseCookieHeader(header: string | undefined) {
  const cookies: Record<string, string> = {}
  for (const pair of (header ?? "").split(";")) {
    const separator = pair.indexOf("=")
    if (separator === -1) continue
    const name = pair.slice(0, separator).trim()
    if (name in cookies) continue // the first occurrence wins
    try {
      cookies[name] = decodeURIComponent(pair.slice(separator + 1).trim())
    } catch {
      // malformed value; ignore the cookie
    }
  }
  return cookies
}

/**
 * Decodes the payload (claims) of a JWT. The signature isn't checked: the token
 * comes from the gateway's encrypted session cookie, which only the gateway
 * can have produced.
 */
function decodeJWTClaims(jwt: string): Record<string, any> | undefined {
  try {
    const claims = JSON.parse(
      Buffer.from(jwt.split(".")[1], "base64url").toString("utf8")
    )
    return claims && typeof claims === "object" ? claims : undefined
  } catch {
    return undefined
  }
}

/**
 * Reads the gateway's encrypted session cookie from the parsed request cookies
 * and returns the
 * claims of the session's `id_token` (issued by the OIDC provider, including
 * `userid`) as JSON, for the `x-artnet-user` header to send to the Artnet
 * services. Returns undefined if there's no valid session, or if its access
 * token has expired. Throws if no session secret is configured for `env`.
 */
export function getArtnetUserHeader(
  cookies: Record<string, string>,
  env: ArtnetEnv
): string | undefined {
  const secret = SESSION_SECRETS[env]
  if (!secret) {
    throw new Error(`No gateway session secret is configured for "${env}"`)
  }

  const { sessionCookieName } = ARTNET_ENVS[env]
  // Logs why a request was or wasn't identified. Never log cookie, session or
  // claim values here: they're credentials and personal data.
  const logError = (outcome: string) =>
    console.error(
      `[Artnet] session "${sessionCookieName}" (${env}): ${outcome}`
    )

  const session = decryptAppSession(
    cookies,
    sessionCookieName,
    secret,
    logError
  )
  if (!session) return undefined

  // `expires_at` (epoch seconds) is when the access token expires. After that
  // the session can't be used to identify the user (the gateway treats it the
  // same way), although the cookie itself may still be valid.
  const { expires_at: accessTokenExpiresAt } = session
  if (
    typeof accessTokenExpiresAt === "number" &&
    accessTokenExpiresAt <= Date.now() / 1000
  ) {
    logError("cookie decrypted, but the access token has expired")
    return undefined
  }

  const idToken = session.id_token
  const claims =
    typeof idToken === "string" ? decodeJWTClaims(idToken) : undefined
  if (!claims) {
    logError("cookie decrypted, but it has no readable id_token")
    return undefined
  }
  // console.log("cookie decrypted and unexpired, sending x-artnet-user")

  // Header values must be ASCII, so escape any other characters (the result is
  // still valid JSON).
  return JSON.stringify(claims).replace(
    /[\u007f-\uffff]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`
  )
}

/**
 * The headers that tell the Artnet services who the user is: `x-artnet-user`
 * (the id_token claims, if there's a valid session) and
 * `x-artnet-sso-logged-in` (if the browser has the non-authoritative SSO
 * cookie, which can be the case even when there's no valid session).
 */
export function buildArtnetUserHeaders({
  user,
  hasSSOLoggedInCookie,
}: {
  user?: string
  hasSSOLoggedInCookie: boolean
}): Record<string, string> {
  return {
    ...(user && { "x-artnet-user": user }),
    ...(hasSSOLoggedInCookie && { "x-artnet-sso-logged-in": "1" }),
  }
}
