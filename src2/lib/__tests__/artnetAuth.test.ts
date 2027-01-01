import { getAnonymousAccessToken } from "../artnetAuth"
import cache from "../cache"
import { loggedFetch } from "../loggedFetch"

jest.mock("../loggedFetch", () => ({ loggedFetch: jest.fn() }))
const mockFetch = loggedFetch as jest.Mock

const respondWith = (body: Record<string, unknown>) =>
  mockFetch.mockImplementation(async () => ({
    status: 200,
    statusText: "OK",
    text: async () => JSON.stringify(body),
  }))

describe("getAnonymousAccessToken", () => {
  beforeEach(() => mockFetch.mockReset())

  it("caches the token until shortly before it expires", async () => {
    const set = jest.spyOn(cache, "set")
    respondWith({ access_token: "token-1", expires_in: 3600 })

    expect(await getAnonymousAccessToken("qa1")).toEqual("token-1")
    expect(await getAnonymousAccessToken("qa1")).toEqual("token-1")
    expect(mockFetch).toHaveBeenCalledTimes(1)
    expect(set).toHaveBeenCalledWith(
      expect.stringContaining("qa1-login"),
      expect.objectContaining({ token: "token-1" }),
      { cacheTtlInSeconds: 3540 }
    )
    set.mockRestore()
  })

  it("doesn't cache a token with no known lifetime", async () => {
    respondWith({ access_token: "token-2" })

    await getAnonymousAccessToken("staging")
    await getAnonymousAccessToken("staging")
    expect(mockFetch).toHaveBeenCalledTimes(2)
  })
})
