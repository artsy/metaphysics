import { runAuthenticatedQuery } from "schema/v2/test/utils"

describe("updateArtnetArtwork mutation", () => {
  const query = `
    mutation {
      updateArtnetArtwork(
        input: {
          id: "artnet-artwork-1"
          published: false
          availability: "sold"
          syncOn: true
        }
      ) {
        artnetArtworkOrError {
          ... on UpdateArtnetArtworkSuccess {
            artnetArtwork {
              internalID
              availability
              published
            }
          }
          ... on UpdateArtnetArtworkFailure {
            mutationError {
              message
            }
          }
        }
      }
    }
  `

  it("updates the ArtnetArtwork", async () => {
    const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      availability: "Sold",
      published: false,
    })

    const data = await runAuthenticatedQuery(query, {
      updateArtnetArtworkLoader,
    })

    expect(updateArtnetArtworkLoader).toHaveBeenCalledWith("artnet-artwork-1", {
      published: false,
      availability: "sold",
      sync_on: true,
    })
    expect(data).toEqual({
      updateArtnetArtwork: {
        artnetArtworkOrError: {
          artnetArtwork: {
            internalID: "artnet-artwork-1",
            availability: "Sold",
            published: false,
          },
        },
      },
    })
  })

  it("passes priceDisplay through as Gravity's price_display", async () => {
    const query = `
      mutation {
        updateArtnetArtwork(
          input: { id: "artnet-artwork-1", priceDisplay: "exact" }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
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

    const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      availability: "for sale",
      price_display: "exact",
    })

    const data = await runAuthenticatedQuery(query, {
      updateArtnetArtworkLoader,
    })

    expect(updateArtnetArtworkLoader).toHaveBeenCalledWith("artnet-artwork-1", {
      price_display: "exact",
    })
    expect(updateArtnetArtworkLoader.mock.calls[0][1]).not.toHaveProperty(
      "availability"
    )
    expect(data).toEqual({
      updateArtnetArtwork: {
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

  it("passes priceFromMinor through as Gravity's price_from_minor", async () => {
    const query = `
      mutation {
        updateArtnetArtwork(
          input: { id: "artnet-artwork-1", priceFromMinor: 500000 }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
              artnetArtwork {
                internalID
              }
            }
          }
        }
      }
    `
    const updateArtnetArtworkLoader = jest
      .fn()
      .mockResolvedValue({ id: "artnet-artwork-1" })

    await runAuthenticatedQuery(query, { updateArtnetArtworkLoader })

    expect(updateArtnetArtworkLoader).toHaveBeenCalledWith("artnet-artwork-1", {
      price_from_minor: 500000,
    })
  })

  it("passes primaryMedium and additionalMediums through to Gravity", async () => {
    const query = `
      mutation {
        updateArtnetArtwork(
          input: {
            id: "artnet-artwork-1"
            primaryMedium: "Sculpture"
            additionalMediums: ["Paintings"]
          }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
              artnetArtwork {
                primaryMedium
                additionalMediums
              }
            }
          }
        }
      }
    `
    const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      primary_medium: "Sculpture",
      additional_mediums: ["Paintings"],
    })

    const data = await runAuthenticatedQuery(query, {
      updateArtnetArtworkLoader,
    })

    expect(updateArtnetArtworkLoader).toHaveBeenCalledWith("artnet-artwork-1", {
      primary_medium: "Sculpture",
      additional_mediums: ["Paintings"],
    })
    expect(
      data.updateArtnetArtwork.artnetArtworkOrError.artnetArtwork
    ).toEqual({ primaryMedium: "Sculpture", additionalMediums: ["Paintings"] })
  })

  // An empty list removes every additional medium, but qs drops empty arrays
  // from the request, so it reaches Gravity as null rather than not at all.
  it("sends an empty additionalMediums to Gravity as null", async () => {
    const query = `
      mutation {
        updateArtnetArtwork(
          input: { id: "artnet-artwork-1", additionalMediums: [] }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
              artnetArtwork {
                internalID
              }
            }
          }
        }
      }
    `
    const updateArtnetArtworkLoader = jest
      .fn()
      .mockResolvedValue({ id: "artnet-artwork-1" })

    await runAuthenticatedQuery(query, { updateArtnetArtworkLoader })

    expect(updateArtnetArtworkLoader).toHaveBeenCalledWith("artnet-artwork-1", {
      additional_mediums: null,
    })
  })

  it("passes materials, priceToMinor and syncOn through", async () => {
    const query = `
      mutation {
        updateArtnetArtwork(
          input: {
            id: "artnet-artwork-1"
            materials: "Oil on canvas"
            priceToMinor: 500000
            syncOn: true
          }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
              artnetArtwork {
                internalID
              }
            }
          }
        }
      }
    `

    const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
    })

    await runAuthenticatedQuery(query, { updateArtnetArtworkLoader })

    expect(updateArtnetArtworkLoader).toHaveBeenCalledWith("artnet-artwork-1", {
      materials: "Oil on canvas",
      sync_on: true,
      price_to_minor: 500000,
    })
  })

  it("passes description through and returns Artnet's own", async () => {
    const query = `
      mutation {
        updateArtnetArtwork(
          input: { id: "artnet-artwork-1", description: "Artnet's own text." }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
              artnetArtwork {
                description
              }
            }
          }
        }
      }
    `

    const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      description: "Artnet's own text.",
    })

    const result = await runAuthenticatedQuery(query, {
      updateArtnetArtworkLoader,
    })

    expect(updateArtnetArtworkLoader).toHaveBeenCalledWith("artnet-artwork-1", {
      description: "Artnet's own text.",
    })
    expect(
      result.updateArtnetArtwork.artnetArtworkOrError.artnetArtwork.description
    ).toEqual("Artnet's own text.")
  })

  it("sends price_to_minor as null to clear it", async () => {
    const query = `
      mutation {
        updateArtnetArtwork(
          input: { id: "artnet-artwork-1", priceToMinor: null, syncOn: true }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
              artnetArtwork {
                internalID
              }
            }
          }
        }
      }
    `

    const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
    })

    await runAuthenticatedQuery(query, { updateArtnetArtworkLoader })

    expect(updateArtnetArtworkLoader).toHaveBeenCalledWith("artnet-artwork-1", {
      sync_on: true,
      price_to_minor: null,
    })
  })

  it("omits price_to_minor entirely when it is not provided", async () => {
    const query = `
      mutation {
        updateArtnetArtwork(
          input: { id: "artnet-artwork-1", syncOn: true }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
              artnetArtwork {
                internalID
              }
            }
          }
        }
      }
    `

    const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
    })

    await runAuthenticatedQuery(query, { updateArtnetArtworkLoader })

    expect(updateArtnetArtworkLoader).toHaveBeenCalledWith("artnet-artwork-1", {
      sync_on: true,
    })
    // toHaveBeenCalledWith treats an undefined value as a missing key, so this
    // is what actually proves omitBy ran.
    expect(updateArtnetArtworkLoader.mock.calls[0][1]).not.toHaveProperty(
      "price_to_minor"
    )
  })

  it("passes syncCore through", async () => {
    const query = `
      mutation {
        updateArtnetArtwork(
          input: { id: "artnet-artwork-1", syncCore: true }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
              artnetArtwork {
                internalID
              }
            }
          }
        }
      }
    `

    const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
    })

    await runAuthenticatedQuery(query, { updateArtnetArtworkLoader })

    expect(updateArtnetArtworkLoader).toHaveBeenCalledWith("artnet-artwork-1", {
      sync_core: true,
    })
  })

  it("refuses an empty editionSetIDs", async () => {
    const query = `
      mutation {
        updateArtnetArtwork(
          input: { id: "artnet-artwork-1", syncFields: [PRICE], editionSetIDs: [] }
        ) {
          artnetArtworkOrError {
            __typename
          }
        }
      }
    `

    const updateArtnetArtworkLoader = jest.fn()

    await expect(
      runAuthenticatedQuery(query, { updateArtnetArtworkLoader })
    ).rejects.toThrow("editionSetIDs can't be empty")
    expect(updateArtnetArtworkLoader).not.toHaveBeenCalled()
  })

  it("passes syncFields and editionSetIDs through", async () => {
    const query = `
      mutation {
        updateArtnetArtwork(
          input: {
            id: "artnet-artwork-1"
            syncFields: [PRICE, AVAILABILITY]
            editionSetIDs: ["edition-set-1"]
          }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
              artnetArtwork {
                internalID
              }
            }
          }
        }
      }
    `

    const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
    })

    await runAuthenticatedQuery(query, { updateArtnetArtworkLoader })

    expect(updateArtnetArtworkLoader).toHaveBeenCalledWith("artnet-artwork-1", {
      sync_fields: ["price", "availability"],
      edition_set_ids: ["edition-set-1"],
    })
  })

  it("refuses a priceToMinor it cannot read rather than clearing the price", async () => {
    const badQuery = `
      mutation {
        updateArtnetArtwork(
          input: { id: "artnet-artwork-1", priceToMinor: "not a number" }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
              artnetArtwork {
                internalID
              }
            }
          }
        }
      }
    `

    const updateArtnetArtworkLoader = jest.fn()

    await expect(
      runAuthenticatedQuery(badQuery, { updateArtnetArtworkLoader })
    ).rejects.toThrow(/Long cannot represent/)

    expect(updateArtnetArtworkLoader).not.toHaveBeenCalled()
  })

  it("returns what the push could not send to Artnet", async () => {
    const skippedQuery = `
      mutation {
        updateArtnetArtwork(
          input: { id: "artnet-artwork-1", syncOn: true }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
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

    const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      skipped: [
        { field: "price", reason: "Currency 'XYZ' is not accepted by Artnet" },
      ],
    })

    const data = await runAuthenticatedQuery(skippedQuery, {
      updateArtnetArtworkLoader,
    })

    expect(data).toEqual({
      updateArtnetArtwork: {
        artnetArtworkOrError: {
          artnetArtwork: { internalID: "artnet-artwork-1" },
          skipped: [
            {
              field: "price",
              reason: "Currency 'XYZ' is not accepted by Artnet",
            },
          ],
        },
      },
    })
  })

  it("returns an empty skipped list when Gravity sends none", async () => {
    const skippedQuery = `
      mutation {
        updateArtnetArtwork(
          input: { id: "artnet-artwork-1", syncOn: true }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
              skipped {
                field
              }
            }
          }
        }
      }
    `

    const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
    })

    const data = await runAuthenticatedQuery(skippedQuery, {
      updateArtnetArtworkLoader,
    })

    expect(data).toEqual({
      updateArtnetArtwork: {
        artnetArtworkOrError: { skipped: [] },
      },
    })
  })

  it("returns a mutation error when Gravity rejects the request", async () => {
    const updateArtnetArtworkLoader = jest
      .fn()
      .mockRejectedValue(
        new Error(
          `https://stagingapi.artsy.net/api/v1/artnet_artwork/artnet-artwork-1 - {"type":"error","message":"Artwork is not in Artnet"}`
        )
      )

    const data = await runAuthenticatedQuery(query, {
      updateArtnetArtworkLoader,
    })

    expect(data).toEqual({
      updateArtnetArtwork: {
        artnetArtworkOrError: {
          mutationError: { message: "Artwork is not in Artnet" },
        },
      },
    })
  })

  it("passes image changes to Gravity and returns the image records", async () => {
    const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      separate_image_sets: true,
      artnet_artwork_images: [
        {
          id: "image-1",
          status: "on_artnet",
          artnet_image_id: "9/a.jpg",
          additional_image_id: null,
          image_url: "https://images.example.com/member-images/9/a.jpg",
        },
        {
          id: "image-2",
          status: "pending_add",
          artnet_image_id: null,
          additional_image_id: "artsy-image-1",
          image_url: null,
        },
      ],
    })

    const data = await runAuthenticatedQuery(
      `
        mutation {
          updateArtnetArtwork(
            input: {
              id: "artnet-artwork-1"
              syncImages: true
              addImageIDs: ["artsy-image-1"]
              removeImageIDs: ["image-3"]
              uploadImageS3Locations: [{ bucket: "uploads", key: "a/b.jpg" }]
              copyImageIDs: ["image-4"]
            }
          ) {
            artnetArtworkOrError {
              ... on UpdateArtnetArtworkSuccess {
                artnetArtwork {
                  hasSeparateImageSets
                  images {
                    internalID
                    status
                    imageURL
                    artsyImageID
                  }
                }
              }
            }
          }
        }
      `,
      { updateArtnetArtworkLoader }
    )

    expect(updateArtnetArtworkLoader).toHaveBeenCalledWith("artnet-artwork-1", {
      sync_images: true,
      add_image_ids: ["artsy-image-1"],
      remove_image_ids: ["image-3"],
      upload_locations: [{ bucket: "uploads", key: "a/b.jpg" }],
      copy_image_ids: ["image-4"],
    })
    expect(data.updateArtnetArtwork.artnetArtworkOrError.artnetArtwork).toEqual(
      {
        hasSeparateImageSets: true,
        images: [
          {
            internalID: "image-1",
            status: "ON_ARTNET",
            imageURL: "https://images.example.com/member-images/9/a.jpg",
            artsyImageID: null,
          },
          {
            internalID: "image-2",
            status: "PENDING_ADD",
            imageURL: null,
            artsyImageID: "artsy-image-1",
          },
        ],
      }
    )
  })

  describe("excludeFromAllArtworks", () => {
    const buildQuery = (value?: boolean) => `
      mutation {
        updateArtnetArtwork(
          input: {
            id: "artnet-artwork-1"
            ${
              value === undefined
                ? "published: true"
                : `excludeFromAllArtworks: ${value}`
            }
          }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
              artnetArtwork {
                excludeFromAllArtworks
              }
            }
          }
        }
      }
    `

    it.each([true, false])("passes %s through to Gravity", async (value) => {
      const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
        id: "artnet-artwork-1",
        exclude_from_all_artworks: value,
      })

      const data = await runAuthenticatedQuery(buildQuery(value), {
        updateArtnetArtworkLoader,
      })

      expect(updateArtnetArtworkLoader).toHaveBeenCalledWith(
        "artnet-artwork-1",
        { exclude_from_all_artworks: value }
      )
      expect(
        data.updateArtnetArtwork.artnetArtworkOrError.artnetArtwork
      ).toEqual({ excludeFromAllArtworks: value })
    })

    it("sends nothing when it is omitted", async () => {
      const updateArtnetArtworkLoader = jest
        .fn()
        .mockResolvedValue({ id: "artnet-artwork-1" })

      const data = await runAuthenticatedQuery(buildQuery(), {
        updateArtnetArtworkLoader,
      })

      expect(updateArtnetArtworkLoader).toHaveBeenCalledWith(
        "artnet-artwork-1",
        { published: true }
      )
      expect(
        data.updateArtnetArtwork.artnetArtworkOrError.artnetArtwork
      ).toEqual({ excludeFromAllArtworks: false })
    })
  })

  it("passes a chosen creator through on its own", async () => {
    const query = `
      mutation {
        updateArtnetArtwork(
          input: { id: "artnet-artwork-1", artnetArtistID: "426249633" }
        ) {
          artnetArtworkOrError {
            ... on UpdateArtnetArtworkSuccess {
              artnetArtwork {
                artnetArtistId
              }
            }
          }
        }
      }
    `

    const updateArtnetArtworkLoader = jest.fn().mockResolvedValue({
      id: "artnet-artwork-1",
      artnet_artist_id: 426249633,
    })

    const data = await runAuthenticatedQuery(query, {
      updateArtnetArtworkLoader,
    })

    expect(updateArtnetArtworkLoader).toHaveBeenCalledWith("artnet-artwork-1", {
      artnet_artist_id: "426249633",
    })
    expect(
      data.updateArtnetArtwork.artnetArtworkOrError.artnetArtwork
    ).toEqual({ artnetArtistId: "426249633" })
  })
})
