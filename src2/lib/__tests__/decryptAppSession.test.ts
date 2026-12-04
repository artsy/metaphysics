import { createCipheriv, hkdfSync, randomBytes } from "crypto"
import { decryptAppSession } from "../decryptAppSession"

// Builds a cookie the way express-openid-connect does: a compact JWE with
// alg "dir" and enc "A256GCM", keyed by HKDF-SHA256(secret, "", "JWE CEK").
const encryptSession = (secret: string, session: object, exp: number) => {
  const key = Buffer.from(
    hkdfSync("sha256", secret, Buffer.alloc(0), "JWE CEK", 32)
  )
  const protectedHeader = Buffer.from(
    JSON.stringify({ alg: "dir", enc: "A256GCM", iat: 1, uat: 1, exp })
  ).toString("base64url")
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", key, iv)
  cipher.setAAD(Buffer.from(protectedHeader, "ascii"))
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(session), "utf8"),
    cipher.final(),
  ])
  return [
    protectedHeader,
    "",
    iv.toString("base64url"),
    ciphertext.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
  ].join(".")
}

describe("decryptAppSession", () => {
  const secret = "a-long-random-secret-for-testing"
  const session = { user: { name: "Zoë", sub: "42" }, filler: "x".repeat(5000) }
  const future = Math.floor(Date.now() / 1000) + 3600
  const jwe = encryptSession(secret, session, future)

  it("decrypts a single cookie", () => {
    expect(decryptAppSession({ gw: jwe }, "gw", secret)).toEqual(session)
  })

  it("reassembles chunked cookies in order", () => {
    const cookies = {
      "gw.2": jwe.slice(4000),
      "gw.0": jwe.slice(0, 2000),
      "gw.1": jwe.slice(2000, 4000),
    }
    expect(decryptAppSession(cookies, "gw", secret)).toEqual(session)
  })

  it("accepts a list of secrets, for rotation", () => {
    expect(decryptAppSession({ gw: jwe }, "gw", ["old", secret])).toEqual(
      session
    )
  })

  it("returns undefined for a missing cookie, wrong secret, tampering or expiry", () => {
    expect(decryptAppSession({}, "gw", secret)).toBeUndefined()
    expect(decryptAppSession({ gw: jwe }, "gw", "wrong")).toBeUndefined()
    expect(
      decryptAppSession({ gw: jwe.slice(0, -3) + "AAA" }, "gw", secret)
    ).toBeUndefined()
    expect(decryptAppSession({ gw: "garbage" }, "gw", secret)).toBeUndefined()
    expect(
      decryptAppSession(
        { gw: encryptSession(secret, session, 5) },
        "gw",
        secret
      )
    ).toBeUndefined()
  })
})
