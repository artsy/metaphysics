import zlib from "zlib"
import { randomBytes } from "crypto"
import config from "config"
import cache, { client, cacheKey } from "lib/cache"

jest.mock("lib/tracer", () => {
  return {
    cacheTracer: {
      get: jest.fn((promise) => promise),
      set: jest.fn((promise) => promise),
      delete: jest.fn((promise) => promise),
    },
  }
})

function parseCacheResponse(data, cacheCompressionDisabled) {
  if (cacheCompressionDisabled) {
    return JSON.parse(data)
  } else {
    return JSON.parse(zlib.inflateSync(Buffer.from(data, "base64")).toString())
  }
}

describe("Cache with compression enabled", () => {
  config.CACHE_COMPRESSION_DISABLED = true

  // FIXME:
  // eslint-disable-next-line jest/no-standalone-expect
  expect(config.CACHE_COMPRESSION_DISABLED).toBe(true)

  describe("when successfully connected to the cache", () => {
    describe("#get", () => {
      beforeEach(async () => await cache.set("get_foo", { bar: "baz" }))

      it("parses the data and resolves the promise", async () => {
        const data = await cache.get("get_foo")

        expect(data.bar).toBe("baz")
      })

      it("round-trips a key longer than memcached's 250-byte limit", async () => {
        const longKey = "get_long/" + "a".repeat(300)
        expect(longKey.length).toBeGreaterThan(250)

        await cache.set(longKey, { bar: "baz" })
        const data = await cache.get(longKey)

        expect(data.bar).toBe("baz")
        // Stored under the hashed, within-limit key — the mock rejects over-long
        // keys, so this fails if _set/_get ever disagree or stop hashing.
        const storedKey = cacheKey(longKey)
        expect(Buffer.byteLength(storedKey)).toBeLessThanOrEqual(250)
        expect((client as any).store[storedKey]).toBeDefined()
      })
    })

    describe("#delete", () => {
      beforeEach(async () => await cache.set("get_foo", { bar: "baz" }))

      it("deletes the data", async () => {
        expect.assertions(1)

        await cache.delete("get_foo")

        let data

        try {
          data = await cache.get("get_foo")

          throw new Error("unexpected error")
        } catch {
          // no-op
        }

        expect(data).toBeUndefined()
      })
    })

    describe("#set", () => {
      describe("with a plain Object", () => {
        it("sets the cache and includes a timestamp", async () => {
          expect.assertions(2)

          await cache.set("set_foo", { bar: "baz" })

          client.get(cacheKey("set_foo"), (_err, data) => {
            const parsed = parseCacheResponse(
              data,
              config.CACHE_COMPRESSION_DISABLED
            )

            expect(parsed.bar).toBe("baz")
            expect(typeof parsed.cached).toBe("number")
          })
        })
      })

      it("with an Array it sets the cache and includes a timestamp", async () => {
        expect.assertions(3)

        await cache.set("set_bar", [{ baz: "qux" }])

        client.get(cacheKey("set_bar"), (_err, data) => {
          const parsed = parseCacheResponse(
            data,
            config.CACHE_COMPRESSION_DISABLED
          )

          expect(parsed.length).toBe(1)
          expect(parsed[0].baz).toBe("qux")
          expect(typeof parsed[0].cached).toBe("number")
        })
      })
    })
  })
})

describe("Cache with compression disabled", () => {
  config.CACHE_COMPRESSION_DISABLED = false

  // FIXME:
  // eslint-disable-next-line jest/no-standalone-expect
  expect(config.CACHE_COMPRESSION_DISABLED).toBe(false) // check that the config is mocked

  describe("when successfully connected to the cache", () => {
    describe("#get", () => {
      beforeEach(async () => await cache.set("get_foo", { bar: "baz" }))

      it("parses the data and resolves the promise", async () => {
        const data = await cache.get("get_foo")

        expect(data.bar).toBe("baz")
      })

      it("round-trips a key longer than memcached's 250-byte limit", async () => {
        const longKey = "get_long/" + "a".repeat(300)
        expect(longKey.length).toBeGreaterThan(250)

        await cache.set(longKey, { bar: "baz" })
        const data = await cache.get(longKey)

        expect(data.bar).toBe("baz")
        // Stored under the hashed, within-limit key — the mock rejects over-long
        // keys, so this fails if _set/_get ever disagree or stop hashing.
        const storedKey = cacheKey(longKey)
        expect(Buffer.byteLength(storedKey)).toBeLessThanOrEqual(250)
        expect((client as any).store[storedKey]).toBeDefined()
      })
    })

    describe("#delete", () => {
      beforeEach(async () => await cache.set("get_foo", { bar: "baz" }))

      it("deletes the data", async () => {
        expect.assertions(1)

        await cache.delete("get_foo")

        let data

        try {
          data = await cache.get("get_foo")

          throw new Error("unexpected error")
        } catch {
          // no-op
        }

        expect(data).toBeUndefined()
      })
    })

    describe("#set", () => {
      describe("with a plain Object", () => {
        it("sets the cache and includes a timestamp", async () => {
          expect.assertions(2)

          await cache.set("set_foo", { bar: "baz" })

          client.get(cacheKey("set_foo"), (_err, data) => {
            const parsed = parseCacheResponse(
              data,
              config.CACHE_COMPRESSION_DISABLED
            )

            expect(parsed.bar).toBe("baz")
            expect(typeof parsed.cached).toBe("number")
          })
        })
      })

      it("with an Array it sets the cache and includes a timestamp", async () => {
        expect.assertions(3)

        await cache.set("set_bar", [{ baz: "qux" }])

        client.get(cacheKey("set_bar"), (_err, data) => {
          const parsed = parseCacheResponse(
            data,
            config.CACHE_COMPRESSION_DISABLED
          )

          expect(parsed.length).toBe(1)
          expect(parsed[0].baz).toBe("qux")
          expect(typeof parsed[0].cached).toBe("number")
        })
      })
    })
  })
})

describe("cacheKey", () => {
  // A short key returns the raw prefix, so it's config-agnostic.
  const prefix = cacheKey("")

  it("returns short keys verbatim (prefix + key)", () => {
    expect(cacheKey("artists/andy-warhol")).toBe(prefix + "artists/andy-warhol")
  })

  it("hashes keys that would exceed memcached's 250-byte limit", () => {
    const longKey =
      "articles/counts?" +
      Array.from(
        { length: 50 },
        (_x, i) => `artist_ids[]=${i}${"a".repeat(23)}`
      ).join("&")

    const result = cacheKey(longKey)

    expect(longKey.length).toBeGreaterThan(250)
    expect(result.length).toBeLessThanOrEqual(250)
    expect(result.startsWith(prefix + "h:")).toBe(true)
    expect(result.slice((prefix + "h:").length)).toMatch(/^[0-9a-f]{64}$/)
  })

  it("hashes a key under 250 characters but over 250 bytes (multi-byte)", () => {
    const key = "é".repeat(130) // 130 chars, 260 bytes in UTF-8

    expect(key.length).toBeLessThanOrEqual(250)
    expect(Buffer.byteLength(key)).toBeGreaterThan(250)

    const result = cacheKey(key)

    expect(result.startsWith(prefix + "h:")).toBe(true)
    expect(Buffer.byteLength(result)).toBeLessThanOrEqual(250)
  })

  it("is deterministic and collision-free for long keys", () => {
    const a = "x".repeat(400)
    const b = "y".repeat(400)

    expect(cacheKey(a)).toBe(cacheKey(a))
    expect(cacheKey(a)).not.toBe(cacheKey(b))
  })
})

describe("size cap for hashed values", () => {
  const store = (client as any).store
  const longKey = () => "skip_large/" + "a".repeat(300)
  // Incompressible, so the stored payload exceeds the 100 KB cap in both the
  // compressed and uncompressed paths.
  const bigValue = { blob: randomBytes(200_000).toString("hex") }

  // The cap is observe-only (0) by default; enable it for these tests.
  const originalCap = config.CACHE_MAX_HASHED_VALUE_BYTES
  beforeAll(() => (config.CACHE_MAX_HASHED_VALUE_BYTES = 100_000))
  afterAll(() => (config.CACHE_MAX_HASHED_VALUE_BYTES = originalCap))

  it("does not cache a hashed (long) key whose value exceeds the cap", async () => {
    const key = longKey()

    await cache.set(key, bigValue)

    expect(store[cacheKey(key)]).toBeUndefined()
  })

  it("still caches a hashed key when the value is small", async () => {
    const key = longKey()

    await cache.set(key, { small: "ok" })

    expect(store[cacheKey(key)]).toBeDefined()
  })

  it("does not cap short keys — only hashed values are gated", async () => {
    await cache.set("short_big", bigValue)

    expect(store[cacheKey("short_big")]).toBeDefined()
  })

  it("caches an oversized hashed value when the cap is disabled (observe-only)", async () => {
    config.CACHE_MAX_HASHED_VALUE_BYTES = 0
    const key = "observe_only/" + "a".repeat(300)

    await cache.set(key, bigValue)

    expect(store[cacheKey(key)]).toBeDefined()
    config.CACHE_MAX_HASHED_VALUE_BYTES = 100_000
  })
})
