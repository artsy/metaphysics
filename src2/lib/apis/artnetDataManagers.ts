import config from "config"
import urljoin from "url-join"
import { getAnonymousAccessToken } from "lib/artnetAuth"
import { ARTNET_ENVS, ArtnetEnv } from "lib/artnetEnv"
import { HTTPError } from "lib/HTTPError"
import { loggedFetch } from "lib/loggedFetch"

// The shared `fetch` helper builds POST bodies from the query string, which
// turns numbers into strings. Artnet expects a typed JSON body, so this talks
// to `fetch` directly.
export default async function artnetDataManagers(
  env: ArtnetEnv,
  path: string,
  {
    method = "GET",
    body,
    userHeaders,
  }: {
    method?: string
    body?: unknown
    userHeaders?: Record<string, string>
  } = {}
): Promise<{ body: any; headers: Headers }> {
  const accessToken = await getAnonymousAccessToken(env)

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
  }
  Object.assign(headers, userHeaders)

  // For local development: artnet-dev.com is protected with Cloudflare Access
  // (never send these credentials to production)
  if (env !== "production" && config.CF_ACCESS_CLIENT_ID) {
    headers["cf-access-client-id"] = config.CF_ACCESS_CLIENT_ID
    headers["cf-access-client-secret"] = config.CF_ACCESS_CLIENT_SECRET!
  }

  const url = urljoin(ARTNET_ENVS[env].apiBase, path)
  const response = await loggedFetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(config.REQUEST_TIMEOUT_MS),
  })

  const text = await response.text()
  if (!response.ok) {
    const message = `${method} ${url} - ${response.status} ${
      response.statusText
    }${text ? ` - ${text}` : " (empty response body)"}`
    console.error(`[Artnet] ${message.slice(0, 2000)}`)
    throw new HTTPError(message, response.status, text)
  }

  return {
    body: text ? JSON.parse(text) : undefined,
    headers: response.headers,
  }
}
