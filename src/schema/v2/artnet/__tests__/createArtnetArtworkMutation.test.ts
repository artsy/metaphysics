import { runAuthenticatedQuery } from "schema/v2/test/utils"

describe("createArtnetArtwork mutation", () => {
  const query = `
    mutation {
      createArtnetArtwork(
        input: { artworkID: "artwork-1", published: true }
      ) {
        artnetArtworkOrError {
          ... on CreateArtnetArtworkSuccess {
            artnetArtwork {
              internalID
              availability
              published
            }
          }
          ... on CreateArtnetArtworkFailure {
            mutationError {
              message
            }
          }
        }
      }
    }
  `

  it("creates the ArtnetArtwork", async () => {
    const createArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      availability: "For Sale",
      published: true,
    })

    const data = await runAuthenticatedQuery(query, {
      createArtnetArtworkLoader,
    })

    expect(createArtnetArtworkLoader).toHaveBeenCalledWith({
      artwork_id: "artwork-1",
      published: true,
    })
    expect(data).toEqual({
      createArtnetArtwork: {
        artnetArtworkOrError: {
          artnetArtwork: {
            internalID: "artnet-artwork-1",
            availability: "For Sale",
            published: true,
          },
        },
      },
    })
  })

  it("returns what the push could not send to Artnet", async () => {
    const skippedQuery = `
      mutation {
        createArtnetArtwork(input: { artworkID: "artwork-1" }) {
          artnetArtworkOrError {
            ... on CreateArtnetArtworkSuccess {
              artnetArtwork {
                internalID
              }
              skipped {
                field
                reason
              }
            }
          }
        }
      }
    `

    const createArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      skipped: [
        { field: "editions", reason: "Artnet accepts at most 100 editions" },
      ],
    })

    const data = await runAuthenticatedQuery(skippedQuery, {
      createArtnetArtworkLoader,
    })

    expect(data).toEqual({
      createArtnetArtwork: {
        artnetArtworkOrError: {
          artnetArtwork: { internalID: "artnet-artwork-1" },
          skipped: [
            {
              field: "editions",
              reason: "Artnet accepts at most 100 editions",
            },
          ],
        },
      },
    })
  })

  it("returns a mutation error when Gravity rejects the request", async () => {
    const createArtnetArtworkLoader = jest
      .fn()
      .mockRejectedValue(
        new Error(
          `https://stagingapi.artsy.net/api/v1/artnet_artwork - {"type":"error","message":"Artwork already has an Artnet artwork"}`
        )
      )

    const data = await runAuthenticatedQuery(query, {
      createArtnetArtworkLoader,
    })

    expect(data).toEqual({
      createArtnetArtwork: {
        artnetArtworkOrError: {
          mutationError: {
            message: "Artwork already has an Artnet artwork",
          },
        },
      },
    })
  })

  it("passes excludeFromAllArtworks through to Gravity", async () => {
    const excludeQuery = `
      mutation {
        createArtnetArtwork(
          input: { artworkID: "artwork-1", excludeFromAllArtworks: true }
        ) {
          artnetArtworkOrError {
            ... on CreateArtnetArtworkSuccess {
              artnetArtwork {
                excludeFromAllArtworks
              }
            }
          }
        }
      }
    `
    const createArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      exclude_from_all_artworks: true,
    })

    const data = await runAuthenticatedQuery(excludeQuery, {
      createArtnetArtworkLoader,
    })

    expect(createArtnetArtworkLoader).toHaveBeenCalledWith({
      artwork_id: "artwork-1",
      exclude_from_all_artworks: true,
    })
    expect(
      data.createArtnetArtwork.artnetArtworkOrError.artnetArtwork
    ).toEqual({ excludeFromAllArtworks: true })
  })
})
