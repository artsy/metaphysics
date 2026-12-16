import { runAuthenticatedQuery, runQuery } from "schema/v2/test/utils"

describe("retryArtnetPushIssue mutation", () => {
  const query = `
    mutation {
      retryArtnetPushIssue(input: { id: "issue-1" }) {
        artnetArtworkOrError {
          ... on RetryArtnetPushIssueSuccess {
            artnetArtwork {
              internalID
              pushIssues {
                internalID
              }
            }
          }
          ... on RetryArtnetPushIssueFailure {
            mutationError {
              message
            }
          }
        }
      }
    }
  `

  it("retries the issue in Gravity and returns the ArtnetArtwork with what is still open", async () => {
    const retryArtnetPushIssueLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      push_issues: [{ id: "issue-2" }],
    })

    const data = await runAuthenticatedQuery(query, {
      retryArtnetPushIssueLoader,
    })

    expect(retryArtnetPushIssueLoader).toHaveBeenCalledWith({
      artnet_push_issue_id: "issue-1",
    })
    expect(data).toEqual({
      retryArtnetPushIssue: {
        artnetArtworkOrError: {
          artnetArtwork: {
            internalID: "artnet-artwork-1",
            pushIssues: [{ internalID: "issue-2" }],
          },
        },
      },
    })
  })

  it("returns a mutation error when Gravity rejects the request", async () => {
    const retryArtnetPushIssueLoader = jest
      .fn()
      .mockRejectedValue(
        new Error(
          `https://stagingapi.artsy.net/api/v1/artnet_push_issue_retry - {"type":"error","message":"ArtnetPushIssue issue-1 cannot be retried"}`
        )
      )

    const data = await runAuthenticatedQuery(query, {
      retryArtnetPushIssueLoader,
    })

    expect(data).toEqual({
      retryArtnetPushIssue: {
        artnetArtworkOrError: {
          mutationError: {
            message: "ArtnetPushIssue issue-1 cannot be retried",
          },
        },
      },
    })
  })

  it("requires the user to be signed in", async () => {
    await expect(runQuery(query, {})).rejects.toThrow(
      "You need to be signed in to perform this action"
    )
  })
})
