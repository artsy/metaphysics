export const ARTNET_ENVS = {
  production: {
    apiBase: "https://api.artnet.com/data-services/",
    oidcIssuer: "https://login.artnet.com",
    clientIdSuffix: "",
    // Name of the gateway's session cookie (its `defaultCookieName` setting)
    sessionCookieName: "gatewaySession",
  },
  staging: {
    apiBase: "https://api.artnet-dev.com/data-services/",
    oidcIssuer: "https://login.artnet-dev.com",
    clientIdSuffix: "",
    // Name of the gateway's session cookie (its `defaultCookieName` setting)
    sessionCookieName: "staging_rc1_gatewaySession",
  },
  qa1: {
    apiBase: "https://qa1-api.artnet-dev.com/data-services/",
    oidcIssuer: "https://qa1-login.artnet-dev.com",
    clientIdSuffix: "-qa1",
    // Name of the gateway's session cookie (its `defaultCookieName` setting)
    sessionCookieName: "qa1_gatewaySession",
  },
  qa2: {
    apiBase: "https://qa2-api.artnet-dev.com/data-services/",
    oidcIssuer: "https://qa2-login.artnet-dev.com",
    clientIdSuffix: "-qa2",
    // Name of the gateway's session cookie (its `defaultCookieName` setting)
    sessionCookieName: "qa2_gatewaySession",
  },
  dev1: {
    apiBase: "https://dev1-api.artnet-dev.com/data-services/",
    // dev1 environment is often configured to re-use existing login deployment
    // in QA2, but this can be changed to dev1's own instance if needed.
    oidcIssuer: "https://qa2-login.artnet-dev.com",
    clientIdSuffix: "-qa2",
    // Name of the gateway's session cookie (its `defaultCookieName` setting)
    sessionCookieName: "dev1_gatewaySession",
  },
  dev1Internal: {
    apiBase:
      "http://dev1-coredata-manager-rest.default.svc.cluster.local:5215/data-services/",
    // dev1 environment is often configured to re-use existing login deployment
    // in QA2, but this can be changed to dev1's own instance if needed.
    oidcIssuer: "https://qa2-login.artnet-dev.com",
    clientIdSuffix: "-qa2",
    // Name of the gateway's session cookie (its `defaultCookieName` setting)
    sessionCookieName: "dev1_gatewaySession",
  },
  local: {
    apiBase: "http://localhost:5108/data-services/",
    oidcIssuer: "https://qa2-login.artnet-dev.com",
    clientIdSuffix: "-qa2",
    // oidcIssuer: "https://login.artnet-dev.com",
    // clientIdSuffix: "",
    // Name of the gateway's session cookie (its `defaultCookieName` setting)
    sessionCookieName: "gatewaySession",
  },
} as const

export type ArtnetEnv = keyof typeof ARTNET_ENVS

// GraphQL endpoint of the users service (schema/artnet-users.graphql), per
// environment.
export const ARTNET_USERS_GRAPHQL_URLS: Partial<Record<ArtnetEnv, string>> = {
  production: "https://graphql.artnet.com/users",
  staging: "https://graphql.artnet-dev.com/users",
  qa1: "https://graphql.artnet-dev.com/qa1/users",
  qa2: "https://graphql.artnet-dev.com/qa2/users",
  dev1: "https://graphql.artnet-dev.com/dev1/users",
  dev1Internal:
    "http://dev1-users-interim-graphql.default.svc.cluster.local:4001/mock-users",
  local: "http://localhost:4001/",
}

/**
 * Picks the Artnet environment from the `X-Artnet-Env` request header. When the
 * header is missing, the default is production, except for requests to
 * localhost, which default to staging.
 */
export function resolveArtnetEnv({
  artnetEnv,
  host,
}: {
  artnetEnv?: string
  host?: string
}): ArtnetEnv {
  const requested = artnetEnv?.trim().toLowerCase()
  if (requested) {
    const env = (Object.keys(ARTNET_ENVS) as ArtnetEnv[]).find(
      (name) => name.toLowerCase() === requested
    )
    if (!env) {
      throw new Error(
        `Unknown X-Artnet-Env "${artnetEnv}". Expected one of: ${Object.keys(
          ARTNET_ENVS
        ).join(", ")}`
      )
    }
    return env
  }

  const hostname = host?.trim().toLowerCase().replace(/:\d+$/, "")
  return hostname === "localhost" ? "staging" : "production"
}
