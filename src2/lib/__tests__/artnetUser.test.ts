import { createCipheriv, hkdfSync, randomBytes } from "crypto"

const secret = "a-long-random-secret-for-testing"
jest.mock("../../config", () => ({
  __esModule: true,
  default: {
    ARTNET_GATEWAY_SESSION_SECRET_STAGING: "a-long-random-secret-for-testing",
  },
}))

import {
  buildArtnetUserHeaders,
  getArtnetUserHeader,
  parseCookieHeader,
} from "../artnetUser"

const encryptSession = (session: object) => {
  const key = Buffer.from(
    hkdfSync("sha256", secret, Buffer.alloc(0), "JWE CEK", 32)
  )
  const exp = Math.floor(Date.now() / 1000) + 3600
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

describe("getArtnetUserHeader", () => {
  const jwt = (claims: object) =>
    [
      "e30",
      Buffer.from(JSON.stringify(claims)).toString("base64url"),
      "sig",
    ].join(".")
  const claims = { sub: "1e53", userid: "8a82", name: "Zoë Tester" }
  const cookie = encryptSession({ id_token: jwt(claims), other: 1 })

  it("returns the decoded id_token claims as JSON", () => {
    const header = `foo=bar; staging_rc1_gatewaySession=${cookie}`
    const result = getArtnetUserHeader(parseCookieHeader(header), "staging")!
    expect(JSON.parse(result)).toEqual(claims)
    // valid in an HTTP header: ASCII only
    expect(result).toMatch(/^[\x20-\x7e]*$/)
  })

  it("returns undefined once the access token has expired", () => {
    const now = Math.floor(Date.now() / 1000)
    const forSession = (expires_at?: number) =>
      parseCookieHeader(
        `staging_rc1_gatewaySession=${encryptSession({
          id_token: jwt(claims),
          expires_at,
        })}`
      )
    expect(getArtnetUserHeader(forSession(now - 10), "staging")).toBeUndefined()
    expect(getArtnetUserHeader(forSession(now + 600), "staging")).toBeDefined()
    // no expiry recorded: can't tell, so the session is used
    expect(getArtnetUserHeader(forSession(undefined), "staging")).toBeDefined()
  })

  it("returns undefined if the id_token isn't a decodable JWT", () => {
    const bad = encryptSession({ id_token: "not-a-jwt" })
    expect(
      getArtnetUserHeader(
        parseCookieHeader(`staging_rc1_gatewaySession=${bad}`),
        "staging"
      )
    ).toBeUndefined()
  })

  it("returns undefined without a cookie for that environment", () => {
    expect(getArtnetUserHeader({}, "staging")).toBeUndefined()
    // right cookie, wrong environment's cookie name
    expect(
      getArtnetUserHeader(
        parseCookieHeader(`gatewaySession=${cookie}`),
        "staging"
      )
    ).toBeUndefined()
  })

  it("throws if no secret is configured for the environment", () => {
    const header = `qa1_gatewaySession=${cookie}`
    const error = 'No gateway session secret is configured for "qa1"'
    expect(() => getArtnetUserHeader(parseCookieHeader(header), "qa1")).toThrow(
      error
    )
    // even without a session cookie
    expect(() => getArtnetUserHeader({}, "qa1")).toThrow(error)
  })
})

describe("buildArtnetUserHeaders", () => {
  it("sends the headers independently of each other", () => {
    expect(
      buildArtnetUserHeaders({ user: '{"a":1}', hasSSOLoggedInCookie: true })
    ).toEqual({ "x-artnet-user": '{"a":1}', "x-artnet-sso-logged-in": "true" })
    expect(buildArtnetUserHeaders({ hasSSOLoggedInCookie: true })).toEqual({
      "x-artnet-sso-logged-in": "true",
    })
    expect(
      buildArtnetUserHeaders({ user: '{"a":1}', hasSSOLoggedInCookie: false })
    ).toEqual({ "x-artnet-user": '{"a":1}' })
    expect(buildArtnetUserHeaders({ hasSSOLoggedInCookie: false })).toEqual({})
  })
})
