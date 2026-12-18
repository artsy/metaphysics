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

  it("sends the price display when it is given", async () => {
    const priceDisplayQuery = `
      mutation {
        createArtnetArtwork(
          input: { artworkID: "artwork-1", priceDisplay: "exact" }
        ) {
          artnetArtworkOrError {
            ... on CreateArtnetArtworkSuccess {
              artnetArtwork {
                internalID
                availability
                priceDisplay
              }
            }
          }
        }
      }
    `

    const createArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      availability: "for sale",
      price_display: "exact",
    })

    const data = await runAuthenticatedQuery(priceDisplayQuery, {
      createArtnetArtworkLoader,
    })

    expect(createArtnetArtworkLoader).toHaveBeenCalledWith({
      artwork_id: "artwork-1",
      price_display: "exact",
    })
    expect(data).toEqual({
      createArtnetArtwork: {
        artnetArtworkOrError: {
          artnetArtwork: {
            internalID: "artnet-artwork-1",
            availability: "for sale",
            priceDisplay: "exact",
          },
        },
      },
    })
  })

  it("leaves the price display out of the request when it is not given", async () => {
    const createArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
    })

    await runAuthenticatedQuery(query, { createArtnetArtworkLoader })

    expect(createArtnetArtworkLoader.mock.calls[0][0]).not.toHaveProperty(
      "price_display"
    )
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

  it("passes a chosen creator through as Gravity's artnet_artist_id", async () => {
    const chosenQuery = `
      mutation {
        createArtnetArtwork(
          input: { artworkID: "artwork-1", artnetArtistID: "426249633" }
        ) {
          artnetArtworkOrError {
            ... on CreateArtnetArtworkSuccess {
              artnetArtwork {
                artnetArtistId
              }
            }
          }
        }
      }
    `
    const createArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      artnet_artist_id: 426249633,
    })

    const data = await runAuthenticatedQuery(chosenQuery, {
      createArtnetArtworkLoader,
    })

    expect(createArtnetArtworkLoader).toHaveBeenCalledWith({
      artwork_id: "artwork-1",
      artnet_artist_id: "426249633",
    })
    expect(
      data.createArtnetArtwork.artnetArtworkOrError.artnetArtwork
    ).toEqual({ artnetArtistId: "426249633" })
  })

  it("returns the candidates for an artist Artnet isn't sure of", async () => {
    const skippedQuery = `
      mutation {
        createArtnetArtwork(input: { artworkID: "artwork-1" }) {
          artnetArtworkOrError {
            ... on CreateArtnetArtworkSuccess {
              skipped {
                field
                code
                candidates {
                  artnetID
                  name
                  isCollaboration
                }
              }
            }
          }
        }
      }
    `
    const createArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      skipped: [
        {
          field: "artist",
          reason:
            "Artnet has no confident match for Andy Warhal; choose from its 1 candidates",
          code: "creator_unconfirmed",
          candidates: [
            {
              id: "426249633",
              name: "Andy Warhol",
              isCollaboration: false,
              members: [],
            },
          ],
        },
        { field: "editions", reason: "Artnet accepts at most 100 editions" },
      ],
    })

    const data = await runAuthenticatedQuery(skippedQuery, {
      createArtnetArtworkLoader,
    })

    expect(data.createArtnetArtwork.artnetArtworkOrError.skipped).toEqual([
      {
        field: "artist",
        code: "creator_unconfirmed",
        candidates: [
          {
            artnetID: "426249633",
            name: "Andy Warhol",
            isCollaboration: false,
          },
        ],
      },
      { field: "editions", code: null, candidates: null },
    ])
  })
})
