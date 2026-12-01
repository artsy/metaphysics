import { runAuthenticatedQuery } from "schema/v2/test/utils"
import { HTTPError } from "lib/HTTPError"

const rule = {
  id: "rule-1",
  partner_id: null,
  kind: "sender_contains",
  pattern: "noreply",
}

const gravityError = (statusCode: number, body: Record<string, unknown>) =>
  new HTTPError("Gravity error", statusCode, body as any)

describe("createEmailIgnoreRule", () => {
  const mutation = `
    mutation {
      createEmailIgnoreRule(input: { pattern: "NoReply" }) {
        emailIgnoreRuleOrError {
          __typename
          ... on CreateEmailIgnoreRuleSuccess {
            emailIgnoreRule { internalID pattern kind }
          }
          ... on CreateEmailIgnoreRuleFailure {
            mutationError { message statusCode }
          }
        }
      }
    }
  `

  it("passes the pattern to Gravity and returns the rule", async () => {
    const createEmailIgnoreRuleLoader = jest.fn().mockResolvedValue(rule)

    const result = await runAuthenticatedQuery(mutation, {
      createEmailIgnoreRuleLoader,
    })

    expect(createEmailIgnoreRuleLoader).toHaveBeenCalledWith({
      pattern: "NoReply",
      kind: undefined,
    })
    expect(result.createEmailIgnoreRule.emailIgnoreRuleOrError).toEqual({
      __typename: "CreateEmailIgnoreRuleSuccess",
      emailIgnoreRule: {
        internalID: "rule-1",
        pattern: "noreply",
        kind: "SENDER_CONTAINS",
      },
    })
  })

  it("returns Gravity's validation error", async () => {
    const result = await runAuthenticatedQuery(mutation, {
      createEmailIgnoreRuleLoader: jest
        .fn()
        .mockRejectedValue(
          gravityError(400, { message: "Pattern has already been taken." })
        ),
    })

    expect(result.createEmailIgnoreRule.emailIgnoreRuleOrError).toMatchObject({
      __typename: "CreateEmailIgnoreRuleFailure",
      mutationError: { statusCode: 400 },
    })
  })
})

describe("deleteEmailIgnoreRule", () => {
  const mutation = `
    mutation {
      deleteEmailIgnoreRule(input: { id: "rule-1" }) {
        emailIgnoreRuleOrError {
          __typename
          ... on DeleteEmailIgnoreRuleSuccess {
            emailIgnoreRule { internalID }
          }
          ... on DeleteEmailIgnoreRuleFailure {
            mutationError { statusCode }
          }
        }
      }
    }
  `

  it("deletes the rule", async () => {
    const deleteEmailIgnoreRuleLoader = jest.fn().mockResolvedValue(rule)

    const result = await runAuthenticatedQuery(mutation, {
      deleteEmailIgnoreRuleLoader,
    })

    expect(deleteEmailIgnoreRuleLoader).toHaveBeenCalledWith("rule-1")
    expect(result.deleteEmailIgnoreRule.emailIgnoreRuleOrError).toEqual({
      __typename: "DeleteEmailIgnoreRuleSuccess",
      emailIgnoreRule: { internalID: "rule-1" },
    })
  })

  it("returns a failure when the rule is missing", async () => {
    const result = await runAuthenticatedQuery(mutation, {
      deleteEmailIgnoreRuleLoader: jest
        .fn()
        .mockRejectedValue(gravityError(404, { error: "Not Found" })),
    })

    expect(result.deleteEmailIgnoreRule.emailIgnoreRuleOrError).toMatchObject({
      __typename: "DeleteEmailIgnoreRuleFailure",
    })
  })
})
