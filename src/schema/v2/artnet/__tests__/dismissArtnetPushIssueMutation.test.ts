import { runAuthenticatedQuery, runQuery } from "schema/v2/test/utils"

describe("dismissArtnetPushIssue mutation", () => {
  const query = `
    mutation {
      dismissArtnetPushIssue(input: { id: "issue-1" }) {
        artnetArtworkOrError {
          ... on DismissArtnetPushIssueSuccess {
            artnetArtwork {
              internalID
              pushIssues {
                internalID
              }
            }
          }
          ... on DismissArtnetPushIssueFailure {
            mutationError {
              message
            }
          }
        }
      }
    }
  `

  it("dismisses the issue in Gravity and returns the ArtnetArtwork with what is still open", async () => {
    const dismissArtnetPushIssueLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      push_issues: [{ id: "issue-2" }],
    })

    const data = await runAuthenticatedQuery(query, {
      dismissArtnetPushIssueLoader,
    })

    expect(dismissArtnetPushIssueLoader).toHaveBeenCalledWith("issue-1", {
      resolution: "dismissed",
    })
    expect(data).toEqual({
      dismissArtnetPushIssue: {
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
    const dismissArtnetPushIssueLoader = jest
      .fn()
      .mockRejectedValue(
        new Error(
          `https://stagingapi.artsy.net/api/v1/artnet_push_issue/issue-1 - {"type":"error","message":"Artnet Push Issue Not Found"}`
        )
      )

    const data = await runAuthenticatedQuery(query, {
      dismissArtnetPushIssueLoader,
    })

    expect(data).toEqual({
      dismissArtnetPushIssue: {
        artnetArtworkOrError: {
          mutationError: {
            message: "Artnet Push Issue Not Found",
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
