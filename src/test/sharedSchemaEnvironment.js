const fs = require("fs")
const path = require("path")
const { TestEnvironment } = require("jest-environment-node")

const SRC = path.resolve(__dirname, "..")
// Mocks, fake timers and config or env edits only reach a test file's own
// modules, so files that use them keep loading the schema per file.
const USES_RUN_QUERY = /schema\/v2\/test\/utils/
const OPT_OUT = /jest\s*\.\s*(mock|spyOn|doMock|useFakeTimers)\(|featureFlags|import config|require\("config"\)|Date\.now\s*=|process\.env\.\w+\s*=[^=]/

let shared

const stub = (request, exports) => {
  const filename = require.resolve(request, { paths: [SRC] })
  require.cache[filename] = { id: filename, filename, loaded: true, exports }
}

const loadSharedSchema = () => {
  if (shared) return shared
  if (fs.existsSync(".env.test"))
    require("dotenv").config({ path: ".env.test" })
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
    const source = fs.readFileSync(context.testPath, "utf8")
    if (USES_RUN_QUERY.test(source) && !OPT_OUT.test(source)) {
      this.global.__SHARED_SCHEMA__ = loadSharedSchema()
    }
  }
}

module.exports = SharedSchemaEnvironment
