import { runAuthenticatedQuery } from "schema/v2/test/utils"
import { HTTPError } from "lib/HTTPError"

const rule = {
  id: "rule-1",
  kind: "sender_contains",
  pattern: "noreply",
}

const gravityError = (statusCode: number, body: Record<string, unknown>) =>
  new HTTPError("Gravity error", statusCode, body as any)

describe("createCRMEmailIgnoreRule", () => {
  const mutation = `
    mutation {
      createCRMEmailIgnoreRule(input: { pattern: "NoReply" }) {
        crmEmailIgnoreRuleOrError {
          __typename
          ... on CreateCRMEmailIgnoreRuleSuccess {
            crmEmailIgnoreRule { internalID pattern kind }
          }
          ... on CreateCRMEmailIgnoreRuleFailure {
            mutationError { message statusCode }
          }
        }
      }
    }
  `

  it("passes the pattern to Gravity and returns the rule", async () => {
    const createCRMEmailIgnoreRuleLoader = jest.fn().mockResolvedValue(rule)

    const result = await runAuthenticatedQuery(mutation, {
      createCRMEmailIgnoreRuleLoader,
    })

    expect(createCRMEmailIgnoreRuleLoader).toHaveBeenCalledWith({
      pattern: "NoReply",
      kind: undefined,
    })
    expect(result.createCRMEmailIgnoreRule.crmEmailIgnoreRuleOrError).toEqual({
      __typename: "CreateCRMEmailIgnoreRuleSuccess",
      crmEmailIgnoreRule: {
        internalID: "rule-1",
        pattern: "noreply",
        kind: "SENDER_CONTAINS",
      },
    })
  })

  it("returns Gravity's validation error", async () => {
    const result = await runAuthenticatedQuery(mutation, {
      createCRMEmailIgnoreRuleLoader: jest
        .fn()
        .mockRejectedValue(
          gravityError(400, { message: "Pattern has already been taken." })
        ),
    })

    expect(
      result.createCRMEmailIgnoreRule.crmEmailIgnoreRuleOrError
    ).toMatchObject({
      __typename: "CreateCRMEmailIgnoreRuleFailure",
      mutationError: { statusCode: 400 },
    })
  })
})

describe("deleteCRMEmailIgnoreRule", () => {
  const mutation = `
    mutation {
      deleteCRMEmailIgnoreRule(input: { id: "rule-1" }) {
        crmEmailIgnoreRuleOrError {
          __typename
          ... on DeleteCRMEmailIgnoreRuleSuccess {
            crmEmailIgnoreRule { internalID }
          }
          ... on DeleteCRMEmailIgnoreRuleFailure {
            mutationError { statusCode }
          }
        }
      }
    }
  `

  it("deletes the rule", async () => {
    const deleteCRMEmailIgnoreRuleLoader = jest.fn().mockResolvedValue(rule)

    const result = await runAuthenticatedQuery(mutation, {
      deleteCRMEmailIgnoreRuleLoader,
    })

    expect(deleteCRMEmailIgnoreRuleLoader).toHaveBeenCalledWith("rule-1")
    expect(result.deleteCRMEmailIgnoreRule.crmEmailIgnoreRuleOrError).toEqual({
      __typename: "DeleteCRMEmailIgnoreRuleSuccess",
      crmEmailIgnoreRule: { internalID: "rule-1" },
    })
  })

  it("returns a failure when the rule is missing", async () => {
    const result = await runAuthenticatedQuery(mutation, {
      deleteCRMEmailIgnoreRuleLoader: jest
        .fn()
        .mockRejectedValue(gravityError(404, { error: "Not Found" })),
    })

    expect(
      result.deleteCRMEmailIgnoreRule.crmEmailIgnoreRuleOrError
    ).toMatchObject({
      __typename: "DeleteCRMEmailIgnoreRuleFailure",
    })
  })
})
