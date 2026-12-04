import { whyNotShared } from "../canShareSchema"

const usesRunQuery = `import { runQuery } from "schema/v2/test/utils"\n`

describe("whyNotShared", () => {
  it("shares a file that only runs queries with plain mock loaders", () => {
    const source = `${usesRunQuery}
      import gql from "lib/gql"
      import { HTTPError } from "lib/HTTPError"
      import fixture from "./fixtures/artwork.json"
      import { ResolverContext } from "types/graphql"
      import type { Artwork } from "types/runtime/gravity"
      import type { build } from "./support"
      const loader = jest.fn()
      afterEach(() => jest.clearAllMocks())
    `
    expect(whyNotShared(source)).toBeNull()
  })

  it("isolates a file that doesn't use runQuery", () => {
    expect(whyNotShared(`import { graphql } from "graphql"`)).toBe(
      "doesn't use runQuery"
    )
  })

  it.each([
    ["jest.mock", `jest.mock("lib/apis/fetch")`, "jest.mock"],
    ["multi-line spyOn", `jest\n  .spyOn(console, "error")`, "jest.spyOn"],
    ["fake timers", `jest.useFakeTimers()`, "jest.useFakeTimers"],
    ["sinon", `sinon.stub(gravity, "get")`, "sinon"],
    ["console reassignment", `console.error = jest.fn()`, "console.error ="],
    ["env writes", `process.env.FOO = "1"`, "process.env"],
    ["config imports", `import { FOO } from "config"`, "config"],
    [
      "feature flags",
      `isFeatureFlagEnabled.mockReturnValue(true)`,
      "FeatureFlag",
    ],
    [
      "source imports",
      `import { x } from "lib/apis/fetch"`,
      'import "lib/apis/fetch"',
    ],
    [
      "helper imports",
      `import { build } from "./support"`,
      'import "./support"',
    ],
    [
      "runtime type modules",
      `import { Artwork } from "types/runtime/gravity"`,
      'import "types/runtime/gravity"',
    ],
  ])("isolates a file with %s", (_name, line, reason) => {
    expect(whyNotShared(`${usesRunQuery}${line}`)).toContain(reason)
  })
})
