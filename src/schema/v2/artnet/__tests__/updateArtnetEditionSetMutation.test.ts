import { runAuthenticatedQuery } from "schema/v2/test/utils"

describe("updateArtnetEditionSet mutation", () => {
  const query = `
    mutation {
      updateArtnetEditionSet(
        input: {
          id: "artnet-edition-set-1"
          priceMinor: 100000
          priceCurrency: "USD"
          saleStatus: FOR_SALE
        }
      ) {
        artnetEditionSetOrError {
          ... on UpdateArtnetEditionSetSuccess {
            artnetEditionSet {
              internalID
              availability
            }
          }
          ... on UpdateArtnetEditionSetFailure {
            mutationError {
              message
            }
          }
        }
      }
    }
  `

  it("updates the ArtnetEditionSet", async () => {
    const updateArtnetEditionSetLoader = jest.fn().mockResolvedValue({
      id: "artnet-edition-set-1",
      availability: "For Sale",
    })

    const data = await runAuthenticatedQuery(query, {
      updateArtnetEditionSetLoader,
    })

    expect(updateArtnetEditionSetLoader).toHaveBeenCalledWith(
      "artnet-edition-set-1",
      {
        price_minor: 100000,
        price_currency: "USD",
        sale_status: "For Sale",
      }
    )
    expect(data).toEqual({
      updateArtnetEditionSet: {
        artnetEditionSetOrError: {
          artnetEditionSet: {
            internalID: "artnet-edition-set-1",
            availability: "For Sale",
          },
        },
      },
    })
  })

  it("sends availability and price display, and reads the price display back", async () => {
    const query = `
      mutation {
        updateArtnetEditionSet(
          input: {
            id: "artnet-edition-set-1"
            availability: "for sale"
            priceDisplay: "exact"
          }
        ) {
          artnetEditionSetOrError {
            ... on UpdateArtnetEditionSetSuccess {
              artnetEditionSet {
                internalID
                availability
                priceDisplay
              }
            }
          }
        }
      }
    `

    const updateArtnetEditionSetLoader = jest.fn().mockResolvedValue({
      id: "artnet-edition-set-1",
      availability: "for sale",
      price_display: "exact",
    })

    const data = await runAuthenticatedQuery(query, {
      updateArtnetEditionSetLoader,
    })

    expect(updateArtnetEditionSetLoader).toHaveBeenCalledWith(
      "artnet-edition-set-1",
      {
        availability: "for sale",
        price_display: "exact",
      }
    )
    expect(updateArtnetEditionSetLoader.mock.calls[0][1]).not.toHaveProperty(
      "sale_status"
    )
    expect(data).toEqual({
      updateArtnetEditionSet: {
        artnetEditionSetOrError: {
          artnetEditionSet: {
            internalID: "artnet-edition-set-1",
            availability: "for sale",
            priceDisplay: "exact",
          },
        },
      },
    })
  })

  it("sends price_minor and price_currency as null to hand the price back", async () => {
    const query = `
      mutation {
        updateArtnetEditionSet(
          input: {
            id: "artnet-edition-set-1"
            priceMinor: null
            priceCurrency: null
          }
        ) {
          artnetEditionSetOrError {
            ... on UpdateArtnetEditionSetSuccess {
              artnetEditionSet {
                internalID
              }
            }
          }
        }
      }
    `

    const updateArtnetEditionSetLoader = jest.fn().mockResolvedValue({
      id: "artnet-edition-set-1",
    })

    await runAuthenticatedQuery(query, { updateArtnetEditionSetLoader })

    expect(updateArtnetEditionSetLoader).toHaveBeenCalledWith(
      "artnet-edition-set-1",
      {
        price_minor: null,
        price_currency: null,
      }
    )
    expect(updateArtnetEditionSetLoader.mock.calls[0][1]).not.toHaveProperty(
      "sale_status"
    )
  })

  it("omits the price keys entirely when only a sale status is sent", async () => {
    const query = `
      mutation {
        updateArtnetEditionSet(
          input: { id: "artnet-edition-set-1", saleStatus: SOLD }
        ) {
          artnetEditionSetOrError {
            ... on UpdateArtnetEditionSetSuccess {
              artnetEditionSet {
                internalID
              }
            }
          }
        }
      }
    `

    const updateArtnetEditionSetLoader = jest.fn().mockResolvedValue({
      id: "artnet-edition-set-1",
    })

    await runAuthenticatedQuery(query, { updateArtnetEditionSetLoader })

    expect(updateArtnetEditionSetLoader).toHaveBeenCalledWith(
      "artnet-edition-set-1",
      {
        sale_status: "Sold",
      }
    )
    // toHaveBeenCalledWith treats an undefined value as a missing key, so these
    // are what actually prove omitBy ran.
    expect(updateArtnetEditionSetLoader.mock.calls[0][1]).not.toHaveProperty(
      "price_minor"
    )
    expect(updateArtnetEditionSetLoader.mock.calls[0][1]).not.toHaveProperty(
      "price_currency"
    )
  })

  it("returns a mutation error when Gravity rejects the request", async () => {
    const updateArtnetEditionSetLoader = jest
      .fn()
      .mockRejectedValue(
        new Error(
          `https://stagingapi.artsy.net/api/v1/artnet_edition_set/artnet-edition-set-1 - {"type":"error","message":"An edition's price needs price_minor and price_currency together, or neither"}`
        )
      )

    const data = await runAuthenticatedQuery(query, {
      updateArtnetEditionSetLoader,
    })

    expect(data).toEqual({
      updateArtnetEditionSet: {
        artnetEditionSetOrError: {
          mutationError: {
            message:
              "An edition's price needs price_minor and price_currency together, or neither",
          },
        },
      },
    })
  })
})
