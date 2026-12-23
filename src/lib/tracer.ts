import config from "config"
import { verbose as debug, error } from "./loggers"
import tracer from "dd-trace"
import { Tags } from "opentracing"

const { DD_TRACER_SERVICE_NAME, DD_TRACER_HOSTNAME } = config

export function init() {
  tracer.init({
    service: DD_TRACER_SERVICE_NAME,
    hostname: DD_TRACER_HOSTNAME,
    plugins: false,
    logger: {
      debug,
      error,
      warn: () => {
        // Noop
      },
      info: () => {
        // Noop
      },
    },
  })
  tracer.use("express", {
    // We want the root spans of MP to be labelled as just `metaphysics`
    service: DD_TRACER_SERVICE_NAME,
    headers: ["User-Agent", "X-User-ID"],
  })
  tracer.use("http", {
    service: `${DD_TRACER_SERVICE_NAME}.http-client`,
  })
  tracer.use("graphql", {
    service: `${DD_TRACER_SERVICE_NAME}.graphql`,
  })
}

const createCommand = (command: string) => <T>(
  promise: Promise<T>
): Promise<T> => {
  const parentScope = tracer.scope().active()
  const span = tracer.startSpan("memcached", {
    childOf: parentScope || undefined,
    tags: {
      [Tags.SPAN_KIND]: Tags.SPAN_KIND_RPC_CLIENT,
      [Tags.DB_TYPE]: "memcached",
      "service.name": `${DD_TRACER_SERVICE_NAME}.memcached`,
      "resource.name": command,
      "span.type": "memcached",
    },
  })

  return promise.then(
    (result) => {
      span.finish()
      return result
    },
    (err) => {
      if (err) {
        span.addTags({
          "error.type": err.name,
          "error.msg": err.message,
          "error.stack": err.stack,
        })
      } else {
        // `cache.get` rejects with no reason on a miss. That is not an error,
        // but the span has to finish or dd-trace never sends the whole trace.
        span.setTag("cache.hit", "false")
      }
      span.finish()
      throw err
    }
  )
}

export function createCacheTracer() {
  return {
    get: createCommand("get"),
    set: createCommand("set"),
    delete: createCommand("delete"),
  }
}
