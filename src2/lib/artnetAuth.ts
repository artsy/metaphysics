import config from "../config"
import { ARTNET_ENVS, ArtnetEnv } from "./artnetEnv"
import cache from "./cache"
import { loggedFetch } from "./loggedFetch"

// Stop using a cached token this long before it expires
const EXPIRY_MARGIN_IN_SECONDS = 60

export async function getAnonymousAccessToken(env: ArtnetEnv): Promise<string> {
  const { oidcIssuer, clientIdSuffix } = ARTNET_ENVS[env]
  const clientId = `${config.OIDC_CLIENT_ID}${clientIdSuffix}`
  // Keyed by issuer and client, so a config change can't pick up an old token
  const key = `artnet-access-token:${oidcIssuer}:${clientId}`

  try {
    const { token } = await cache.get<{ token: string }>(key)
    return token
  } catch {
    // Not cached, or memcached is unavailable
  }

  const { token, expiresIn } = await requestNewArtnetAccessToken(env, clientId)
  const ttl = expiresIn - EXPIRY_MARGIN_IN_SECONDS
  // Without a known lifetime, don't cache: the token could outlive its validity
  if (ttl > 0) {
    await cache.set(key, { token }, { cacheTtlInSeconds: ttl })
  }
  return token
}

async function requestNewArtnetAccessToken(
  env: ArtnetEnv,
  clientId: string
): Promise<{ token: string; expiresIn: number }> {
  const { oidcIssuer } = ARTNET_ENVS[env]
  const clientSecret =
    env === "production"
      ? config.OIDC_CLIENT_SECRET_PRODUCTION
      : config.OIDC_CLIENT_SECRET_NON_PRODUCTION

  const headers: Record<string, string> = {
    "content-type": "application/x-www-form-urlencoded",
  }
  // For local development: these headers are used to access artnet-dev.com
  // from localhost (artnet-dev.com is protected with Cloudflare Access / Zero
  // Trust). Never send them to production.
  if (env !== "production" && config.CF_ACCESS_CLIENT_ID) {
    headers["cf-access-client-id"] = config.CF_ACCESS_CLIENT_ID
    headers["cf-access-client-secret"] = config.CF_ACCESS_CLIENT_SECRET!
  }

  const response = await loggedFetch(`${oidcIssuer}/connect/token`, {
    method: "POST",
    headers,
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret ?? "",
      grant_type: "client_credentials",
    }),
  })
  const text = await response.text()
  let data: any
  try {
    data = JSON.parse(text)
  } catch {
    // Not JSON, e.g. a Cloudflare Access login page
  }

  if (!data?.access_token) {
    const message = `Failed to get access token for Artnet env "${env}" (client "${clientId}"): ${
      response.status
    } ${response.statusText} - ${text.slice(0, 500) || "(empty response body)"}`
    console.error(`[Artnet] ${message}`)
    throw new Error(message)
  }

  return { token: data.access_token, expiresIn: Number(data.expires_in) || 0 }
}
