import { runAuthenticatedQuery } from "schema/v2/test/utils"

describe("cleanupArtnetPartner mutation", () => {
  const query = `
    mutation {
      cleanupArtnetPartner(input: { partnerID: "partner-1" }) {
        cleanupArtnetPartnerOrError {
          ... on CleanupArtnetPartnerSuccess {
            isQueued
          }
          ... on CleanupArtnetPartnerFailure {
            mutationError {
              type
              message
            }
          }
        }
      }
    }
  `

  it("queues the cleanup", async () => {
    const cleanupArtnetPartnerLoader = jest
      .fn()
      .mockResolvedValue({ queued: true })

    const data = await runAuthenticatedQuery(query, {
      cleanupArtnetPartnerLoader,
    })

    expect(cleanupArtnetPartnerLoader).toHaveBeenCalledWith({
      partner_id: "partner-1",
    })
    expect(data).toEqual({
      cleanupArtnetPartner: {
        cleanupArtnetPartnerOrError: { isQueued: true },
      },
    })
  })

  it("returns a mutation error when Gravity refuses", async () => {
    const cleanupArtnetPartnerLoader = () =>
      Promise.reject(
        new Error(
          `https://stagingapi.artsy.net/api/v1/artnet_import/cleanup - {"type":"error","message":"An Artnet import is in progress for this partner"}`
        )
      )

    const data = await runAuthenticatedQuery(query, {
      cleanupArtnetPartnerLoader,
    })

    expect(data).toEqual({
      cleanupArtnetPartner: {
        cleanupArtnetPartnerOrError: {
          mutationError: {
            type: "error",
            message: "An Artnet import is in progress for this partner",
          },
        },
      },
    })
  })
})
