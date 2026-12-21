import gql from "lib/gql"
import { HTTPError } from "lib/HTTPError"
import { runAuthenticatedQuery } from "schema/v2/test/utils"

describe("BulkUpdateArtworksMetadataMutation", () => {
  const mutation = gql`
    mutation {
      bulkUpdateArtworksMetadata(
        input: {
          id: "partner123"
          source: ARTWORKS_LIST
          metadata: {
            artistIds: ["artist1", "artist2"]
            artsyShippingDomestic: true
            artsyShippingInternational: false
            attributionClass: "limited edition"
            availability: SOLD
            dates: [2020, 2021]
            editionSetsCount: 2
            hasCertificateOfAuthenticity: true
            coaByGallery: true
            coaByAuthenticatingBody: null
            conditionDescription: "Excellent"
            domesticShippingFeeCents: 20000
            locationId: "location456"
            internationalShippingFeeCents: 30000
            category: "Painting"
            ecommerce: true
            medium: "Oil on Canvas"
            offer: false
            pickupAvailable: true
            priceAdjustment: -5
            priceListed: 1000
            displayPriceRange: true
            provenance: "Owned by a famous collector"
            published: true
            signature: "Signed by the artist in the bottom right corner"
            title: "A Beautiful Artwork"
          }
          filters: {
            artworkIds: ["artwork1", "artwork2"]
            availability: FOR_SALE
            locationId: "oldLocation"
            partnerArtistId: "artist789"
            published: true
          }
        }
      ) {
        bulkUpdateArtworksMetadataOrError {
          __typename
          ... on BulkUpdateArtworksMetadataMutationSuccess {
            updatedPartnerArtworks {
              count
              ids
            }
            skippedPartnerArtworks {
              count
              ids
            }
          }
          ... on BulkUpdateArtworksMetadataMutationFailure {
            mutationError {
              error
              message
            }
          }
        }
      }
    }
  `

  it("updates multiple artworks metadata", async () => {
    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 2,
        errors: {
          count: 1,
          ids: ["artwork3"],
        },
      }),
    }

    const result = await runAuthenticatedQuery(mutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        metadata: {
          artist_ids: ["artist1", "artist2"],
          artsy_shipping_domestic: true,
          artsy_shipping_international: false,
          attribution_class: "limited edition",
          condition_description: "Excellent",
          availability: "sold",
          dates: [2020, 2021],
          edition_sets_count: 2,
          certificate_of_authenticity: true,
          coa_by_gallery: true,
          coa_by_authenticating_body: null,
          domestic_shipping_fee_cents: 20000,
          location_id: "location456",
          international_shipping_fee_cents: 30000,
          category: "Painting",
          ecommerce: true,
          offer: false,
          pickup_available: true,
          price_adjustment: -5,
          price_listed: 1000,
          display_price_range: true,
          published: true,
          provenance: "Owned by a famous collector",
          medium: "Oil on Canvas",
          signature: "Signed by the artist in the bottom right corner",
          title: "A Beautiful Artwork",
        },
        filters: {
          artwork_ids: ["artwork1", "artwork2"],
          availability: "for sale",
          location_id: "oldLocation",
          partner_artist_id: "artist789",
          partner_list_id: undefined,
          published: true,
        },
        source: "artworks_list",
      }
    )

    expect(result).toEqual({
      bulkUpdateArtworksMetadata: {
        bulkUpdateArtworksMetadataOrError: {
          __typename: "BulkUpdateArtworksMetadataMutationSuccess",
          updatedPartnerArtworks: {
            count: 2,
            ids: [],
          },
          skippedPartnerArtworks: {
            count: 1,
            ids: ["artwork3"],
          },
        },
      },
    })
  })

  it("respects the partnerListId filter parameter", async () => {
    const mutationWithPartnerListFilter = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: {
            id: "partner123"
            source: PARTNER_LIST
            metadata: { category: "Painting" }
            filters: { partnerListId: "list-uuid-123" }
          }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 3,
        errors: {
          count: 0,
          ids: [],
        },
      }),
    }

    await runAuthenticatedQuery(mutationWithPartnerListFilter, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        source: "os_list",
        metadata: {
          category: "Painting",
        },
        filters: {
          partner_list_id: "list-uuid-123",
        },
      }
    )
  })

  it("respects the filter parameters", async () => {
    const mutationWithFilterOnly = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: {
            id: "partner123"
            metadata: { category: "Sculpture" }
            filters: { partnerArtistId: "artist789" }
          }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 5,
        errors: {
          count: 0,
          ids: [],
        },
      }),
    }

    await runAuthenticatedQuery(mutationWithFilterOnly, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        metadata: {
          category: "Sculpture",
        },
        filters: {
          partner_artist_id: "artist789",
        },
      }
    )
  })

  it("updates price visibility for exact price", async () => {
    const exactPriceMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: { id: "partner123", metadata: { exactPrice: true } }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 3,
        errors: {
          count: 0,
          ids: [],
        },
      }),
    }

    await runAuthenticatedQuery(exactPriceMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        metadata: {
          exact_price: true,
        },
      }
    )
  })

  it("updates price visibility for price range", async () => {
    const priceRangeMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: { id: "partner123", metadata: { displayPriceRange: true } }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 3,
        errors: {
          count: 0,
          ids: [],
        },
      }),
    }

    await runAuthenticatedQuery(priceRangeMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        metadata: {
          display_price_range: true,
        },
      }
    )
  })

  it("updates price visibility for price on request", async () => {
    const priceOnRequestMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: { id: "partner123", metadata: { priceHidden: true } }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 3,
        errors: {
          count: 0,
          ids: [],
        },
      }),
    }

    await runAuthenticatedQuery(priceOnRequestMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        metadata: {
          price_hidden: true,
        },
      }
    )
  })

  it("handles gravity API errors gracefully", async () => {
    const context = {
      updatePartnerArtworksMetadataLoader: () =>
        Promise.reject(new HTTPError(`Forbidden`, 403, "Gravity Error")),
    }

    const result = await runAuthenticatedQuery(mutation, context)

    expect(result).toEqual({
      bulkUpdateArtworksMetadata: {
        bulkUpdateArtworksMetadataOrError: {
          __typename: "BulkUpdateArtworksMetadataMutationFailure",
          mutationError: {
            error: null,
            message: "Gravity Error",
          },
        },
      },
    })
  })

  it("updates artworks with single signature type", async () => {
    const signatureTypeMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: {
            id: "partner123"
            metadata: { signatureTypes: [HAND_SIGNED_BY_ARTIST] }
          }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 1,
        errors: {
          count: 0,
          ids: [],
        },
      }),
    }

    await runAuthenticatedQuery(signatureTypeMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        metadata: {
          not_signed: false,
          signed_by_artist: true,
          signed_in_plate: false,
          stamped_by_artist_estate: false,
          sticker_label: false,
          signed_other: false,
        },
      }
    )
  })

  it("updates artworks with multiple signature types", async () => {
    const signatureTypeMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: {
            id: "partner123"
            metadata: {
              signatureTypes: [HAND_SIGNED_BY_ARTIST, SIGNED_IN_PLATE]
            }
          }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 1,
        errors: {
          count: 0,
          ids: [],
        },
      }),
    }

    await runAuthenticatedQuery(signatureTypeMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        metadata: {
          not_signed: false,
          signed_by_artist: true,
          signed_in_plate: true,
          stamped_by_artist_estate: false,
          sticker_label: false,
          signed_other: false,
        },
      }
    )
  })

  it("updates artworks with empty signature types array", async () => {
    const signatureTypeMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: { id: "partner123", metadata: { signatureTypes: [] } }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 1,
        errors: {
          count: 0,
          ids: [],
        },
      }),
    }

    await runAuthenticatedQuery(signatureTypeMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        metadata: {
          not_signed: false,
          signed_by_artist: false,
          signed_in_plate: false,
          stamped_by_artist_estate: false,
          sticker_label: false,
          signed_other: false,
        },
      }
    )
  })

  it("updates artworks with dates field", async () => {
    const datesMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: { id: "partner123", metadata: { dates: [1990, 1995, 2000] } }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 2,
        errors: {
          count: 0,
          ids: [],
        },
      }),
    }

    await runAuthenticatedQuery(datesMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        metadata: {
          dates: [1990, 1995, 2000],
        },
      }
    )
  })

  it("updates artworks with priceCurrency field", async () => {
    const priceCurrencyMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: { id: "partner123", metadata: { priceCurrency: "USD" } }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 3,
        errors: {
          count: 0,
          ids: [],
        },
      }),
    }

    await runAuthenticatedQuery(priceCurrencyMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        metadata: {
          price_currency: "USD",
        },
      }
    )
  })

  it("updates artworks with flat shipping fees and priceCurrency", async () => {
    const flatFeesWithCurrencyMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: {
            id: "partner123"
            metadata: {
              domesticShippingFeeCents: 5000
              internationalShippingFeeCents: 10000
              priceCurrency: "EUR"
            }
          }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 5,
        errors: {
          count: 0,
          ids: [],
        },
      }),
    }

    await runAuthenticatedQuery(flatFeesWithCurrencyMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        metadata: {
          domestic_shipping_fee_cents: 5000,
          international_shipping_fee_cents: 10000,
          price_currency: "EUR",
        },
      }
    )
  })

  it("passes update_catalog when provided", async () => {
    const updateCatalogMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: {
            id: "partner123"
            updateCatalog: true
            metadata: { category: "Painting" }
            filters: { artworkIds: ["artwork1"] }
          }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 1,
        errors: { count: 0, ids: [] },
      }),
    }

    await runAuthenticatedQuery(updateCatalogMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      expect.objectContaining({
        update_catalog: true,
      })
    )
  })

  it("passes flat price adjustment, currency and rounding to gravity", async () => {
    const flatAdjustmentMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: {
            id: "partner123"
            updateCatalog: true
            metadata: {
              priceAdjustmentAmount: -250.5
              priceCurrency: "GBP"
              priceRounding: UP
            }
          }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 1,
        errors: { count: 0, ids: [] },
      }),
    }

    await runAuthenticatedQuery(flatAdjustmentMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      expect.objectContaining({
        update_catalog: true,
        metadata: expect.objectContaining({
          price_adjustment_amount: -250.5,
          price_currency: "GBP",
          price_rounding: "up",
        }),
      })
    )
  })

  it.each([
    ["DOWN", "down"],
    ["NONE", "none"],
  ])("maps priceRounding %s to %s", async (graphqlValue, gravityValue) => {
    const roundingMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: {
            id: "partner123"
            updateCatalog: true
            metadata: { priceAdjustment: 10, priceRounding: ${graphqlValue} }
          }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 1,
        errors: { count: 0, ids: [] },
      }),
    }

    await runAuthenticatedQuery(roundingMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      expect.objectContaining({
        metadata: expect.objectContaining({
          price_adjustment: 10,
          price_rounding: gravityValue,
        }),
      })
    )
  })

  it("omits the new price fields from the gravity payload when not provided", async () => {
    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 1,
        errors: { count: 0, ids: [] },
      }),
    }

    await runAuthenticatedQuery(mutation, context)

    const [
      ,
      payload,
    ] = context.updatePartnerArtworksMetadataLoader.mock.calls[0]
    const serialized = JSON.parse(JSON.stringify(payload))
    expect(serialized.metadata).not.toHaveProperty("price_adjustment_amount")
    expect(serialized.metadata).not.toHaveProperty("price_rounding")
  })

  it("updates artworks with dimension fields", async () => {
    const dimensionMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: {
            id: "partner123"
            metadata: {
              height: "24"
              width: "36"
              depth: "2"
              diameter: "10"
              metric: "in"
            }
          }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 1,
        errors: { count: 0, ids: [] },
      }),
    }

    await runAuthenticatedQuery(dimensionMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        metadata: {
          height: "24",
          width: "36",
          depth: "2",
          diameter: "10",
          metric: "in",
        },
      }
    )
  })

  it("updates artworks with privateNotes field", async () => {
    const privateNotesMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: {
            id: "partner123"
            metadata: { privateNotes: "Internal note about condition" }
          }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 1,
        errors: { count: 0, ids: [] },
      }),
    }

    await runAuthenticatedQuery(privateNotesMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      {
        metadata: {
          private_notes: "Internal note about condition",
        },
      }
    )
  })

  it("passes artsy_listing in metadata when provided", async () => {
    const artsyListingMutation = gql`
      mutation {
        bulkUpdateArtworksMetadata(
          input: {
            id: "partner123"
            metadata: { artsyListing: false }
            filters: { artworkIds: ["artwork1"] }
          }
        ) {
          bulkUpdateArtworksMetadataOrError {
            __typename
          }
        }
      }
    `

    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 1,
        errors: { count: 0, ids: [] },
      }),
    }

    await runAuthenticatedQuery(artsyListingMutation, context)

    expect(context.updatePartnerArtworksMetadataLoader).toHaveBeenCalledWith(
      "partner123",
      expect.objectContaining({
        metadata: expect.objectContaining({
          artsy_listing: false,
        }),
      })
    )
  })

  it("passes resetPublishedAt to Gravity as reset_published_at", async () => {
    const context = {
      updatePartnerArtworksMetadataLoader: jest.fn().mockResolvedValue({
        success: 1,
        errors: { count: 0, ids: [] },
      }),
    }

    await runAuthenticatedQuery(
      `
        mutation {
          bulkUpdateArtworksMetadata(
            input: {
              id: "partner123"
              source: ARTWORKS_LIST
              metadata: { resetPublishedAt: true }
              filters: { artworkIds: ["artwork1"] }
            }
          ) {
            bulkUpdateArtworksMetadataOrError {
              __typename
            }
          }
        }
      `,
      context
    )

    const [
      ,
      options,
    ] = context.updatePartnerArtworksMetadataLoader.mock.calls[0]
    expect(options.metadata.reset_published_at).toBe(true)
  })
})
