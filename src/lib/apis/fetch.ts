import { AsyncResource } from "async_hooks"
import { assign, compact, omitBy } from "lodash"
import { Agent, interceptors } from "undici"
import { parse as parseURL } from "url"
import config from "config"
import { HTTPError } from "lib/HTTPError"
import { parse, stringify } from "qs"
import { isExisty } from "lib/helpers"

interface RequestBodyParams {
  body?: Record<string, unknown>
  json?: boolean
}

interface URLAndRequestBodyParams extends RequestBodyParams {
  url: string
}

export const constructUrlAndParams = (
  method: string,
  url: string
): URLAndRequestBodyParams => {
  const opts: RequestBodyParams = {}

  if (method === "PUT" || method === "POST" || method === "DELETE") {
    const [path, queryParams] = url.split("?")
    const parsedParams = parse(queryParams, { arrayLimit: 1000 })

    let body

    if (isExisty(parsedParams)) {
      // If the query params are formatted in a 0, 1, 2 way we know it's an array
      // disguised as an object. Convert it back to an array.
      // TODO: Extract this into own PR and write a test
      const isArray = Object.keys(parsedParams)
        .map(Number)
        .every((key) => !Number.isNaN(key) && typeof key === "number")

      if (isArray) {
        const arrayParams = Object.entries(parsedParams).map(
          ([_, entry]) => entry
        )
        body = arrayParams
      } else {
        // We need to allow `key: null` to be sent in a way that unsets (`null`), and not as an empty string
        body = Object.keys(parsedParams).reduce((acc, key) => {
          acc[key] = parsedParams[key] === "" ? null : parsedParams[key]
          return acc
        }, {})
      }

      opts.body = body
      opts.json = true

      return { url: path, ...opts }
    }
  }

  const [path, queryParams] = url.split("?")
  const parsedParams = parse(queryParams, { arrayLimit: 1000 })

  // For GETs, we need to be sure we're making requests using brackets notation
  // since backends dont understand indicies (for GET)
  const reformattedQueryParams = stringify(parsedParams, {
    arrayFormat: "brackets",
  })

  return {
    url: reformattedQueryParams ? `${path}?${reformattedQueryParams}` : path,
  }
}

interface FetchOptions {
  /** Sent URL-encoded as the body, instead of the URL’s query params. */
  form?: Record<string, unknown>
  headers?: Record<string, any>
  method?: string
  timeout?: number
  userAgent?: string
  // Loaders also pass options that are meant for themselves.
  [key: string]: unknown
}

// HTTP/1.1 only and no limit on connections per host, as before undici.
const agent = new Agent({
  allowH2: false,
  connect: { timeout: config.REQUEST_TIMEOUT_MS },
})

const redirectingAgent = agent.compose(
  interceptors.redirect({ maxRedirections: 10 })
)

const parseJSONOrKeep = (text: string) => {
  if (text === "") return undefined
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

const buildBody = ({ body, form, headers, json }) => {
  if (form) {
    return {
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: stringify(form, { format: "RFC3986" }),
    }
  }

  if (json) {
    const names = Object.keys(headers).map((name) => name.toLowerCase())
    return {
      headers: {
        ...(!names.includes("accept") && { accept: "application/json" }),
        ...(!names.includes("content-type") && {
          "content-type": "application/json",
        }),
      },
      body: JSON.stringify(body),
    }
  }

  return { headers: {}, body: undefined }
}

// TODO: This `any` is a shame, but
// the type seems to be a bit of a mix of the original
// response and some faffing
export default async (
  url: string,
  options: FetchOptions = {}
): Promise<any> => {
  const {
    form,
    method = "GET",
    timeout = config.REQUEST_TIMEOUT_MS,
    userAgent,
  } = options

  const { url: cleanedUrl, body, json } = constructUrlAndParams(method, url)

  // The WHATWG `URL` (and so `undici.request`) resolves `..` segments, which
  // would let an ID of `..` reach another endpoint. This parser keeps them.
  const uri = parseURL(cleanedUrl)

  const headers = omitBy(
    assign(
      {},
      { "User-Agent": userAgent ? `${userAgent}; Metaphysics` : "Metaphysics" },
      options.headers
    ),
    (value) => value === undefined
  )
  const requestBody = buildBody({ body, form, headers, json })

  // dd-trace leaves the undici span active in the calling context, which would
  // nest every later span under it. Contain it in a scope of its own.
  const response = await new AsyncResource("fetch").runInAsyncScope(() =>
    (method === "GET" ? redirectingAgent : agent).request({
      origin: `${uri.protocol}//${uri.host}`,
      path: uri.path || "/",
      method: method as any,
      headers: { ...headers, ...requestBody.headers },
      body: requestBody.body,
      headersTimeout: timeout,
      bodyTimeout: timeout,
    })
  )

  const text = await response.body.text()

  // If there is a non-200 status code, reject.
  if (response.statusCode < 200 || response.statusCode >= 300) {
    const errorBody = json ? parseJSONOrKeep(text) : text

    // Clients see this message, so swap the (cluster-internal) host for a
    // fixed one. Keep the `http...` prefix: Eigen parses the body out with
    // /http.* (\{.*)$/ and old app builds can't be updated.
    const message = compact([
      uri.path && `http://upstream${uri.path}`,
      // If the body is a string, we can include it in the message.
      typeof errorBody === "string" ? errorBody : response.statusText,
    ]).join(" - ")
    const httpError = new HTTPError(message, response.statusCode, errorBody)
    httpError.url = uri.href
    throw httpError
  }

  return {
    body: text === "" ? text : JSON.parse(text),
    headers: response.headers,
  }
}
