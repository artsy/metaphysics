const fs = require("fs")
const path = require("path")
const { TestEnvironment } = require("jest-environment-node")
const { whyNotShared } = require("./canShareSchema")
const { globalStubs } = require("./globalStubs")

const SRC = path.resolve(__dirname, "..")

let shared

const stub = (request, exports) => {
  const filename = require.resolve(request, { paths: [SRC] })
  require.cache[filename] = { id: filename, filename, loaded: true, exports }
}

// The shared schema runs in this realm, but test files throw their own realm's
// Errors, which fail graphql-js' `instanceof Error` and become “Unexpected
// error value”. Check the brand instead, like it does for GraphQLErrors.
const acceptErrorsFromOtherRealms = () => {
  const toErrorModule = require("graphql/jsutils/toError")
  const { toError } = toErrorModule
  if (typeof toError !== "function") {
    throw new Error(
      "graphql/jsutils/toError no longer exports toError; update acceptErrorsFromOtherRealms"
    )
  }
  toErrorModule.toError = (thrownValue) =>
    Object.prototype.toString.call(thrownValue) === "[object Error]"
      ? thrownValue
      : toError(thrownValue)
}

const loadSharedSchema = () => {
  if (shared) return shared
  acceptErrorsFromOtherRealms()
  if (fs.existsSync(".env.test")) {
    require("dotenv").config({ path: ".env.test" })
  }
  require("@babel/register")({
    extensions: [".ts", ".js"],
    ignore: [(p) => p.includes("node_modules") && !p.includes("extract-files")],
    cache: true,
  })
  const stubs = globalStubs(() => () => undefined)
  stub("debug", stubs.debug)
  stub(path.join(SRC, "lib/featureFlags"), stubs.featureFlags)
  shared = {
    graphql: require("graphql"),
    HTTPError: require(path.join(SRC, "lib/HTTPError")),
    schema: require(path.join(SRC, "schema/v2")),
  }
  return shared
}

const SHARED_SCHEMA_HINT = `

This test file ran against the shared schema (see “Shared schema” in docs/testing.md).
If it passes with SHARED_SCHEMA=false, add /** @jest-environment node */ to the top of the file.`

const addSharedSchemaHint = (error) => {
  if (!error || typeof error !== "object") return
  if (typeof error.stack !== "string") {
    error.message += SHARED_SCHEMA_HINT
    return
  }
  const [message, ...frames] = error.stack.split("\n    at ")
  error.stack = [message + SHARED_SCHEMA_HINT, ...frames].join("\n    at ")
}

/**
 * Builds the v2 schema once per worker and hands it to test files that can
 * share it. See “Shared schema” in docs/testing.md.
 */
class SharedSchemaEnvironment extends TestEnvironment {
  constructor(config, context) {
    super(config, context)
    const reason = this.whyNotShared(config.globalConfig, context.testPath)
    if (process.env.SHARED_SCHEMA_DEBUG) {
      const file = path.relative(process.cwd(), context.testPath)
      console.log(`${file}: ${reason ? `isolated (${reason})` : "shared"}`)
    }
    this.shared = !reason
    if (this.shared) this.global.__SHARED_SCHEMA__ = loadSharedSchema()
  }

  handleTestEvent(event) {
    const failed = ["test_fn_failure", "hook_failure"].includes(event.name)
    if (this.shared && failed) addSharedSchemaHint(event.error)
  }

  whyNotShared({ watch, watchAll, collectCoverage }, testPath) {
    if (process.env.SHARED_SCHEMA === "false") return "SHARED_SCHEMA=false"
    if (watch || watchAll) return "watch mode"
    if (collectCoverage) return "coverage"
    return whyNotShared(fs.readFileSync(testPath, "utf8"))
  }
}

module.exports = SharedSchemaEnvironment
