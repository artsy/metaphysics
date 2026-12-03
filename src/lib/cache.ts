import zlib from "zlib"
import { createHash } from "crypto"
import { isArray } from "lodash"
import config from "config"
import { error, verbose } from "./loggers"
import Memcached from "memcached"
import { createCacheTracer } from "./tracer"
import { createStatsClient } from "./stats"

const {
  NODE_ENV,
  MEMCACHED_URL,
  MEMCACHED_MAX_POOL,
  CACHE_COMPRESSION_DISABLED,
  CACHE_LIFETIME_IN_SECONDS,
  CACHE_NAMESPACE,
  CACHE_RETRIEVAL_TIMEOUT_MS,
} = config

const isTest = NODE_ENV === "test"

const VerboseEvents = [
  "issue",
  "failure",
  "reconnecting",
  "reconnect",
  "remove",
]

const uncompressedKeyPrefix = "::"
const cacheVersion = "v1"

// Hash keys over memcached's 250-byte limit; short keys stay verbatim, so no existing entry changes.
const MAX_KEY_LENGTH = 250

const keyPrefix = () =>
  CACHE_COMPRESSION_DISABLED
    ? CACHE_NAMESPACE + uncompressedKeyPrefix
    : CACHE_NAMESPACE + cacheVersion

// Single source of truth for the key + whether it was hashed, so cacheKey and
// the cache.key_hashed metric can't drift apart.
const buildKey = (key): { key: string; hashed: boolean } => {
  const prefix = keyPrefix()
  const fullKey = prefix + key
  if (Buffer.byteLength(fullKey) <= MAX_KEY_LENGTH) {
    return { key: fullKey, hashed: false }
  }
  // sha256 (not md5): md5 throws under FIPS-mode Node and trips scanners; the
  // 64-char hex digest still fits well under the 250-byte limit.
  const hashed =
    prefix + "h:" + createHash("sha256").update(String(key)).digest("hex")
  return { key: hashed, hashed: true }
}

export const cacheKey = (key) => buildKey(key).key

const deflateP = (dataz) => {
  return new Promise<Buffer>((resolve, reject) =>
    zlib.deflate(JSON.stringify(dataz), (err, deflatedData) => {
      if (err) {
        reject(err)
      } else {
        resolve(deflatedData)
      }
    })
  )
}

function createMockClient() {
  const store = {}
  // Mirror memcached: reject keys over the byte limit, so tests fail if the
  // production code ever hands an unhashed over-long key to the client.
  const rejectIfTooLong = (key, cb) => {
    if (Buffer.byteLength(key) > MAX_KEY_LENGTH) {
      cb(new Error(`Key too long: ${Buffer.byteLength(key)} bytes`))
      return true
    }
    return false
  }
  return {
    store,
    get: (key, cb) => rejectIfTooLong(key, cb) || cb(null, store[key]),
    set: (key, data, _options, cb) => {
      if (rejectIfTooLong(key, cb)) return
      store[key] = data
      cb()
    },
    del: (key, cb) => {
      if (rejectIfTooLong(key, cb)) return
      delete store[key]
      cb()
    },
    // Just to satisfy rate-limit-memcached
    increment: (_key, _value, cb) => cb(false),
  }
}

function createMemcachedClient() {
  const client = new Memcached(MEMCACHED_URL, {
    poolSize: MEMCACHED_MAX_POOL,
  })
  VerboseEvents.forEach((event) => {
    client.on(event, () => verbose(`[Cache] ${event}`))
  })
  return client
}

export const client = isTest ? createMockClient() : createMemcachedClient()

const cacheTracer: ReturnType<typeof createCacheTracer> = isTest
  ? { get: (x) => x, set: (x) => x, delete: (x) => x }
  : createCacheTracer()

const statsClient = isTest ? null : createStatsClient()

// First path segment only — a bounded tag value; the full path carries ids that would blow up cardinality.
const keyRoot = (key) => String(key).split(/[/?]/)[0]

// Build the memcached key once per call, emitting cache.key_hashed if it was
// hashed. Callers reuse the returned key for both the client and any logging.
const resolveKey = (key) => {
  const built = buildKey(key)
  if (built.hashed) {
    statsClient?.increment("cache.key_hashed", 1, { root: keyRoot(key) })
  }
  return built
}

// Hashed (long-key) values were never cacheable before, so skipping the large
// ones can't regress an existing entry — it just stops oversized batch bodies
// from filling memcached and evicting live keys. Record every hashed value's
// stored size by root so the cap can be tuned against the real distribution.
const skipOversizedHashedValue = (hashed, payload, key) => {
  if (!hashed) return false
  const bytes = Buffer.byteLength(payload)
  statsClient?.distribution("cache.hashed_value_bytes", bytes, {
    root: keyRoot(key),
  })
  // Read dynamically so the cap can be tuned (and tested) without a redeploy;
  // 0 means observe-only — record the size but don't skip.
  const cap = config.CACHE_MAX_HASHED_VALUE_BYTES
  if (cap > 0 && bytes > cap) {
    statsClient?.increment("cache.key_skipped_large", 1, { root: keyRoot(key) })
    return true
  }
  return false
}

function _get<T>(key) {
  const { key: memcachedKey } = resolveKey(key)
  return new Promise<T>((resolve, reject) => {
    let timeoutId: NodeJS.Timeout | null = setTimeout(() => {
      timeoutId = null
      const err = new Error(
        `[Cache#get] Timeout for key ${memcachedKey} (raw: ${key})`
      )
      statsClient.increment("cache.timeout")
      error(err)
      reject(err)
    }, CACHE_RETRIEVAL_TIMEOUT_MS)

    client.get(memcachedKey, (err, data) => {
      if (timeoutId) {
        clearTimeout(timeoutId)
      } else {
        // timed out and already rejected promise, no need to continue
        return
      }

      if (err) {
        error(err)
        reject(err)
      } else if (data) {
        if (CACHE_COMPRESSION_DISABLED) {
          resolve(JSON.parse(data.toString()))
        } else {
          zlib.inflate(Buffer.from(data, "base64"), (er, inflatedData) => {
            if (er) {
              reject(er)
            } else {
              resolve(JSON.parse(inflatedData.toString()))
            }
          })
        }
      } else {
        reject()
      }
    })
  })
}

export interface CacheOptions {
  cacheTtlInSeconds?: number
}

function _set(key, data, options: CacheOptions) {
  const { key: memcachedKey, hashed } = resolveKey(key)
  const timestamp = new Date().getTime()
  /* eslint-disable no-param-reassign */
  if (isArray(data)) {
    data.forEach((datum) => {
      datum && (datum.cached = timestamp)
    })
  } else {
    data.cached = timestamp
  }
  /* eslint-enable no-param-reassign */

  const cacheTtl = options.cacheTtlInSeconds || CACHE_LIFETIME_IN_SECONDS
  if (CACHE_COMPRESSION_DISABLED) {
    return new Promise<void>((resolve, reject) => {
      const payload = JSON.stringify(data)
      if (skipOversizedHashedValue(hashed, payload, key)) {
        resolve()
        return
      }
      verbose(`CACHE SET: ${memcachedKey}: ${payload}`)
      client.set(memcachedKey, payload, cacheTtl, (err) => {
        err ? reject(err) : resolve()
      })
    }).catch(error)
  } else {
    return deflateP(data)
      .then((deflatedData) => {
        const payload = deflatedData.toString("base64")
        if (skipOversizedHashedValue(hashed, payload, key)) return
        verbose(`CACHE SET: ${memcachedKey}: ${payload}`)

        return new Promise<void>((resolve, reject) => {
          client.set(memcachedKey, payload, cacheTtl, (err) =>
            err ? reject(err) : resolve()
          )
        })
      })
      .catch(error)
  }
}

const _delete = (key) =>
  new Promise<void>((resolve, reject) =>
    client.del(cacheKey(key), (err) => {
      err ? reject(err) : resolve()
    })
  )

export default {
  get: <T = any>(key: string) => {
    return cacheTracer.get(_get<T>(key))
  },

  set: (key: string, data: any, options: CacheOptions = {}) => {
    return cacheTracer.set(_set(key, data, options))
  },

  delete: (key: string) => {
    return cacheTracer.delete(_delete(key))
  },
}
