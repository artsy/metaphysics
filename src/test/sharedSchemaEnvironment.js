const fs = require("fs")
const path = require("path")
const { TestEnvironment } = require("jest-environment-node")

const SRC = path.resolve(__dirname, "..")

// Mocks, spies, fake timers and config, env or console edits only reach a test
// file's own modules, so only files that clearly avoid them share the schema.
const SAFE_JEST_CALLS = new Set([
  "fn",
  "Mock",
  "Mocked",
  "MockedFunction",
  "clearAllMocks",
  "resetAllMocks",
  "restoreAllMocks",
  "setTimeout",
])
const SAFE_IMPORTS = new Set([
  "schema/v2/test/utils",
  "lib/gql",
  "lib/HTTPError",
])
const RISKY = /\bsinon\b|console\.\w+\s*=|process\.env|MockDate|\bDate\.now\s*=|\bconfig\b|featureFlags/

const canShareSchema = (source) => {
  if (!source.includes("schema/v2/test/utils") || RISKY.test(source)) {
    return false
  }
  const jestCalls = [...source.matchAll(/\bjest\s*\.\s*(\w+)/g)]
  if (jestCalls.some(([, name]) => !SAFE_JEST_CALLS.has(name))) return false
  const imports = [
    ...source.matchAll(/(?:from\s+|require\()\s*["']([^"']+)["']/g),
  ]
  return imports.every(([, request]) => {
    if (SAFE_IMPORTS.has(request)) return true
    if (request.startsWith(".")) return /fixture|\.json$/i.test(request)
    return !/^(lib|schema|types|directives|config|test)\b/.test(request)
  })
}

let shared

const stub = (request, exports) => {
  const filename = require.resolve(request, { paths: [SRC] })
  require.cache[filename] = { id: filename, filename, loaded: true, exports }
}

const loadSharedSchema = () => {
  if (shared) return shared
  if (fs.existsSync(".env.test")) {
    require("dotenv").config({ path: ".env.test" })
  }
  require("@babel/register")({
    extensions: [".ts", ".js"],
    ignore: [(p) => p.includes("node_modules") && !p.includes("extract-files")],
    cache: true,
  })
  stub("debug", () => () => undefined)
  stub(path.join(SRC, "lib/featureFlags"), {
    isFeatureFlagEnabled: () => undefined,
    initializeFeatureFlags: () => undefined,
  })
  shared = {
    schema: require(path.join(SRC, "schema/v2")).schema,
    graphql: require("graphql").graphql,
    HTTPError: require(path.join(SRC, "lib/HTTPError")),
  }
  return shared
}

class SharedSchemaEnvironment extends TestEnvironment {
  constructor(config, context) {
    super(config, context)
    const { watch, watchAll, collectCoverage } = config.globalConfig
    if (watch || watchAll || collectCoverage) return
    if (canShareSchema(fs.readFileSync(context.testPath, "utf8"))) {
      this.global.__SHARED_SCHEMA__ = loadSharedSchema()
    }
  }
}

module.exports = SharedSchemaEnvironment
