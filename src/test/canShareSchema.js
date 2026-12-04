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
  "schema/v2",
  "types/graphql",
])
// TypeScript removes these before the code runs.
const TYPE_ONLY_IMPORT = /import\s+type\s[^;]*?from\s*["'][^"']+["']/g
const RISKY = /\bsinon\b|console\.\w+\s*=|process\.env|MockDate|\bDate\.now\s*=|\bconfig\b|featureFlag/i

const isSafeImport = (request) => {
  if (SAFE_IMPORTS.has(request)) return true
  if (request.startsWith(".")) return /fixture|\.json$/i.test(request)
  return !/^(lib|schema|types|directives|config|test)\b/.test(request)
}

/**
 * Returns why a test file can't use the shared schema, or null if it can.
 */
const whyNotShared = (source) => {
  if (!source.includes("schema/v2/test/utils")) return "doesn't use runQuery"
  const risky = source.match(RISKY)
  if (risky) return risky[0]
  for (const [, name] of source.matchAll(/\bjest\s*\.\s*(\w+)/g)) {
    if (!SAFE_JEST_CALLS.has(name)) return `jest.${name}`
  }
  const imports = /(?:from\s+|require\()\s*["']([^"']+)["']/g
  const runtimeSource = source.replace(TYPE_ONLY_IMPORT, "")
  for (const [, request] of runtimeSource.matchAll(imports)) {
    if (!isSafeImport(request)) return `import "${request}"`
  }
  return null
}

module.exports = { whyNotShared }
