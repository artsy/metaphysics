/**
 * `fetch` that logs each request to Artnet, and explains failures. Node reports
 * network errors as just "fetch failed", with the actual reason (DNS, TLS,
 * refused connection, etc.) in `error.cause`.
 *
 * Logs with `console` so the output doesn't depend on `DEBUG`. Never log headers
 * or request bodies here: they contain credentials.
 */
export async function loggedFetch(
  input: string | URL,
  init?: RequestInit
): Promise<Response> {
  const request = `${init?.method ?? "GET"} ${input}`
  const start = Date.now()
  const elapsed = () => `${Date.now() - start}ms`

  try {
    const response = await fetch(input, init)
    console.log(`[Artnet] ${request} -> ${response.status} (${elapsed()})`)
    return response
  } catch (error) {
    const message = `${request} failed after ${elapsed()}: ${describeError(
      error
    )}`
    console.error(`[Artnet] ${message}`, error)
    throw new Error(message)
  }
}

/** Joins the messages of an error, its `cause` chain and aggregated errors */
export function describeError(error: any): string {
  if (!error) return String(error)

  let description = [error.name, error.code, error.message]
    .filter((part) => typeof part === "string" && part)
    .join(" ")

  // Set when connecting to each of a host's addresses fails
  if (Array.isArray(error.errors)) {
    description += ` [${error.errors.map(describeError).join("; ")}]`
  }
  if (error.cause) {
    description += ` <- ${describeError(error.cause)}`
  }

  return description
}
