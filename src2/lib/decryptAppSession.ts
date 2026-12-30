import { createDecipheriv, hkdfSync } from "crypto"

// Decrypts the session cookie set by express-openid-connect (used by the
// graphql-gateway-api) without depending on that library.
//
// With the library's default (stateless) session store, the cookie value is a
// compact JWE: alg "dir", enc "A256GCM", encrypted with a key derived from the
// app's session secret using HKDF-SHA256 (empty salt, info "JWE CEK").
// Nothing separate is signed: the GCM auth tag is what makes it tamper-proof.
// Large sessions are split into `<name>.0`, `<name>.1`, ... chunks.

const ENCRYPTION_INFO = "JWE CEK"

const deriveKey = (secret: string) =>
  Buffer.from(hkdfSync("sha256", secret, Buffer.alloc(0), ENCRYPTION_INFO, 32))

/** Reassembles the (possibly chunked) cookie value from parsed cookies. */
function getCookieValue(cookies: Record<string, string>, name: string) {
  if (cookies[name]) return cookies[name]

  const chunks = Object.entries(cookies)
    .map(([key, value]) => {
      const match = key.match(new RegExp(`^${name}\\.(\\d+)$`))
      return match ? ([Number(match[1]), value] as const) : null
    })
    .filter((chunk) => chunk !== null)
    .sort((a, b) => a[0] - b[0])
  return chunks.length ? chunks.map(([, value]) => value).join("") : undefined
}

function decryptJWE(jwe: string, secret: string) {
  const [protectedHeader, encryptedKey, iv, ciphertext, tag] = jwe.split(".")
  if (!tag || encryptedKey !== "") throw new Error("Not a direct-mode JWE")

  const header = JSON.parse(
    Buffer.from(protectedHeader, "base64url").toString("utf8")
  )
  if (header.alg !== "dir" || header.enc !== "A256GCM") {
    throw new Error(`Unsupported JWE: alg=${header.alg} enc=${header.enc}`)
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    deriveKey(secret),
    Buffer.from(iv, "base64url")
  )
  // For JWE, the additional authenticated data is the encoded protected header
  decipher.setAAD(Buffer.from(protectedHeader, "ascii"))
  decipher.setAuthTag(Buffer.from(tag, "base64url"))
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(ciphertext, "base64url")),
    decipher.final(), // throws if the secret is wrong or the cookie was altered
  ])
  return { header, data: JSON.parse(plaintext.toString("utf8")) }
}

/**
 * @param cookies parsed request cookies (e.g. from the `cookie` package)
 * @param name the gateway's session cookie name (without any `.0` suffix)
 * @param secret the gateway's APP_SESSION_SECRET (or several, if it rotates)
 * @param onFailure told why there's no session (never includes cookie contents)
 * @returns the session contents, or undefined if there's no valid, unexpired
 * session cookie
 */
export function decryptAppSession(
  cookies: Record<string, string>,
  name: string,
  secret: string | string[],
  onFailure?: (reason: string) => void
): Record<string, any> | undefined {
  const value = getCookieValue(cookies, name)
  if (!value) {
    onFailure?.("cookie not received")
    return undefined
  }

  for (const candidate of Array.isArray(secret) ? secret : [secret]) {
    try {
      const { header, data } = decryptJWE(value, candidate)
      if (header.exp && header.exp < Date.now() / 1000) {
        onFailure?.("cookie decrypted, but it has expired")
        return undefined
      }
      return data
    } catch {
      // wrong secret (e.g. rotated) or invalid cookie; try the next one
    }
  }
  onFailure?.("cookie received, but it could not be decrypted")
  return undefined
}
