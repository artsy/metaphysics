import { runQuery } from "schema/v2/test/utils"
import gql from "lib/gql"

describe("CatalogArtwork.artnetArtwork", () => {
  const mockArtworkWithArtnetArtwork = (artnetArtwork) => () =>
    Promise.resolve({
      id: "some-artwork",
      _id: "artwork-internal-id",
      title: "Some Artwork",
      catalog_artwork: {
        id: "catalog-artwork-id",
        artnet_artwork: artnetArtwork,
      },
    })

  it("returns null when artnet_artwork is not present", async () => {
    const query = gql`
      {
        artwork(id: "some-artwork") {
          catalogArtwork {
            artnetArtwork {
              internalID
            }
          }
        }
      }
    `

    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithArtnetArtwork(null),
    })

    expect(data).toEqual({
      artwork: { catalogArtwork: { artnetArtwork: null } },
    })
  })

  it("returns scalar fields", async () => {
    const query = gql`
      {
        artwork(id: "some-artwork") {
          catalogArtwork {
            artnetArtwork {
              internalID
              artnetId
              artnetArtistId
              availability
              published
              priceCurrency
              primaryMedium
              additionalMediums
              mediums
              materials
            }
          }
        }
      }
    `

    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithArtnetArtwork({
        id: "artnet-artwork-id",
        artnet_id: "12345",
        artnet_artist_id: 67890,
        availability: "Price on Request",
        published: true,
        price_currency: "USD",
        primary_medium: "Paintings",
        additional_mediums: ["Works on paper"],
        materials: "Oil on canvas",
      }),
    })

    expect(data).toEqual({
      artwork: {
        catalogArtwork: {
          artnetArtwork: {
            internalID: "artnet-artwork-id",
            artnetId: "12345",
            artnetArtistId: "67890",
            availability: "Price on Request",
            published: true,
            priceCurrency: "USD",
            primaryMedium: "Paintings",
            additionalMediums: ["Works on paper"],
            mediums: ["Paintings", "Works on paper"],
            materials: "Oil on canvas",
          },
        },
      },
    })
  })

  it("returns where a Delete stands", async () => {
    const query = gql`
      {
        artwork(id: "some-artwork") {
          catalogArtwork {
            artnetArtwork {
              deleteInFlight
              lastDeleteMessages
            }
          }
        }
      }
    `

    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithArtnetArtwork({
        id: "artnet-artwork-id",
        delete_in_flight: false,
        last_delete_messages: ["Unable to read artwork data"],
      }),
    })

    expect(data).toEqual({
      artwork: {
        catalogArtwork: {
          artnetArtwork: {
            deleteInFlight: false,
            lastDeleteMessages: ["Unable to read artwork data"],
          },
        },
      },
    })
  })

  it("reads no Delete when Gravity does not send the Delete state", async () => {
    const query = gql`
      {
        artwork(id: "some-artwork") {
          catalogArtwork {
            artnetArtwork {
              deleteInFlight
              lastDeleteMessages
            }
          }
        }
      }
    `

    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithArtnetArtwork({ id: "artnet-artwork-id" }),
    })

    expect(data.artwork.catalogArtwork.artnetArtwork).toEqual({
      deleteInFlight: false,
      lastDeleteMessages: [],
    })
  })

  it("returns an empty list when additional_mediums is not present", async () => {
    const query = gql`
      {
        artwork(id: "some-artwork") {
          catalogArtwork {
            artnetArtwork {
              primaryMedium
              additionalMediums
              mediums
              materials
            }
          }
        }
      }
    `

    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithArtnetArtwork({
        id: "artnet-artwork-id",
      }),
    })

    expect(data).toEqual({
      artwork: {
        catalogArtwork: {
          artnetArtwork: {
            primaryMedium: null,
            additionalMediums: [],
            mediums: [],
            materials: null,
          },
        },
      },
    })
  })

  it("returns priceFrom as a Money type and priceTo as null when absent", async () => {
    const query = gql`
      {
        artwork(id: "some-artwork") {
          catalogArtwork {
            artnetArtwork {
              priceFrom {
                major
                minor
                currencyCode
                display
              }
              priceTo {
                major
              }
            }
          }
        }
      }
    `

    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithArtnetArtwork({
        id: "artnet-artwork-id",
        price_from_minor: 250000,
        price_currency: "USD",
      }),
    })

    expect(data).toEqual({
      artwork: {
        catalogArtwork: {
          artnetArtwork: {
            priceFrom: {
              major: 2500,
              minor: 250000,
              currencyCode: "USD",
              display: "US$2,500",
            },
            priceTo: null,
          },
        },
      },
    })
  })

  it("returns null for priceFrom when price_currency is missing, without throwing", async () => {
    const query = gql`
      {
        artwork(id: "some-artwork") {
          catalogArtwork {
            artnetArtwork {
              priceFrom {
                major
              }
            }
          }
        }
      }
    `

    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithArtnetArtwork({
        id: "artnet-artwork-id",
        price_from_minor: 250000,
        price_currency: null,
      }),
    })

    expect(data).toEqual({
      artwork: {
        catalogArtwork: { artnetArtwork: { priceFrom: null } },
      },
    })
  })

  it("returns nested artnetEditionSets", async () => {
    const query = gql`
      {
        artwork(id: "some-artwork") {
          catalogArtwork {
            artnetArtwork {
              artnetEditionSets {
                internalID
                catalogEditionSetId
                artnetId
                label
                availability
                priceFrom {
                  major
                }
                priceTo {
                  major
                }
              }
            }
          }
        }
      }
    `

    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithArtnetArtwork({
        id: "artnet-artwork-id",
        artnet_edition_sets: [
          {
            id: "artnet-edition-set-1",
            catalog_edition_set_id: "catalog-edition-set-1",
            artnet_id: 1000,
            label: "Edition of 10",
            availability: "For Sale",
            price_from_minor: 100000,
            price_to_minor: 200000,
            price_currency: "USD",
          },
        ],
      }),
    })

    expect(data).toEqual({
      artwork: {
        catalogArtwork: {
          artnetArtwork: {
            artnetEditionSets: [
              {
                internalID: "artnet-edition-set-1",
                catalogEditionSetId: "catalog-edition-set-1",
                artnetId: "1000",
                label: "Edition of 10",
                availability: "For Sale",
                priceFrom: { major: 1000 },
                priceTo: { major: 2000 },
              },
            ],
          },
        },
      },
    })
  })

  it("returns the Inventory availability and price display on the artwork and its edition sets", async () => {
    const query = gql`
      {
        artwork(id: "some-artwork") {
          catalogArtwork {
            artnetArtwork {
              availability
              priceDisplay
              artnetEditionSets {
                availability
                priceDisplay
              }
            }
          }
        }
      }
    `

    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithArtnetArtwork({
        id: "artnet-artwork-id",
        availability: "for sale",
        price_display: "exact",
        artnet_edition_sets: [
          {
            id: "artnet-edition-set-1",
            availability: "sold",
            price_display: "hidden",
          },
        ],
      }),
    })

    expect(data).toEqual({
      artwork: {
        catalogArtwork: {
          artnetArtwork: {
            availability: "for sale",
            priceDisplay: "exact",
            artnetEditionSets: [
              { availability: "sold", priceDisplay: "hidden" },
            ],
          },
        },
      },
    })
  })

  it("returns null availability and price display for a work Artnet sent no status for", async () => {
    const query = gql`
      {
        artwork(id: "some-artwork") {
          catalogArtwork {
            artnetArtwork {
              availability
              priceDisplay
              artnetEditionSets {
                availability
                priceDisplay
              }
            }
          }
        }
      }
    `

    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithArtnetArtwork({
        id: "artnet-artwork-id",
        availability: null,
        price_display: null,
        artnet_edition_sets: [
          {
            id: "artnet-edition-set-1",
            availability: null,
            price_display: null,
          },
        ],
      }),
    })

    expect(data).toEqual({
      artwork: {
        catalogArtwork: {
          artnetArtwork: {
            availability: null,
            priceDisplay: null,
            artnetEditionSets: [{ availability: null, priceDisplay: null }],
          },
        },
      },
    })
  })

  it("returns an empty list when artnet_edition_sets is not present", async () => {
    const query = gql`
      {
        artwork(id: "some-artwork") {
          catalogArtwork {
            artnetArtwork {
              artnetEditionSets {
                internalID
              }
            }
          }
        }
      }
    `

    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithArtnetArtwork({
        id: "artnet-artwork-id",
      }),
    })

    expect(data).toEqual({
      artwork: {
        catalogArtwork: { artnetArtwork: { artnetEditionSets: [] } },
      },
    })
  })

  it("returns createdAt and updatedAt dates", async () => {
    const query = gql`
      {
        artwork(id: "some-artwork") {
          catalogArtwork {
            artnetArtwork {
              createdAt
              updatedAt
            }
          }
        }
      }
    `

    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithArtnetArtwork({
        id: "artnet-artwork-id",
        created_at: "2024-01-15T10:30:00Z",
        updated_at: "2024-06-20T14:45:00Z",
      }),
    })

    expect(data).toEqual({
      artwork: {
        catalogArtwork: {
          artnetArtwork: {
            createdAt: "2024-01-15T10:30:00Z",
            updatedAt: "2024-06-20T14:45:00Z",
          },
        },
      },
    })
  })
})

describe("CatalogArtwork.artnetArtwork.pushIssues", () => {
  const mockArtworkWithIssues = (value) => () =>
    Promise.resolve({
      id: "some-artwork",
      _id: "artwork-internal-id",
      catalog_artwork: {
        id: "catalog-artwork-id",
        artnet_artwork: { id: "artnet-artwork-id", push_issues: value },
      },
    })

  const query = gql`
    {
      artwork(id: "some-artwork") {
        catalogArtwork {
          artnetArtwork {
            pushIssues {
              internalID
              field
              code
              severity
              message
              actionType
              attemptedValue
              artnetArtworkImageID
              isRetryable
              occurredAt
            }
          }
        }
      }
    }
  `

  const pushIssues = async (value) => {
    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithIssues(value),
    })
    return data.artwork.catalogArtwork.artnetArtwork.pushIssues
  }

  const issue = (overrides = {}) => ({
    id: "issue-id",
    artnet_artwork_id: "artnet-artwork-id",
    artnet_push_task_id: "push-task-id",
    artnet_artwork_image_id: null,
    artwork_id: "artwork-internal-id",
    action_type: "Edit",
    field: "year",
    code: "invalid_year",
    severity: "error",
    message:
      "A year range can't end before it starts: FromYear is after ToYear",
    attempted_value: { workYear: { fromYear: 2020, toYear: 2010 } },
    retryable: true,
    occurred_at: "2026-12-02T12:00:00Z",
    ...overrides,
  })

  it("is empty for an artwork whose pushes all landed", async () => {
    expect(await pushIssues([])).toEqual([])
  })

  it("is empty when Gravity does not report issues", async () => {
    expect(await pushIssues(undefined)).toEqual([])
  })

  it("reports what the issue is about, how bad it is and what Artnet said", async () => {
    expect(await pushIssues([issue()])).toEqual([
      {
        internalID: "issue-id",
        field: "YEAR",
        code: "invalid_year",
        severity: "ERROR",
        message:
          "A year range can't end before it starts: FromYear is after ToYear",
        actionType: "Edit",
        attemptedValue: { workYear: { fromYear: 2020, toYear: 2010 } },
        artnetArtworkImageID: null,
        isRetryable: true,
        occurredAt: "2026-12-02T12:00:00Z",
      },
    ])
  })

  it("reports an issue about the whole record with no field", async () => {
    const [result] = await pushIssues([
      issue({
        field: null,
        code: "outcome_unknown",
        severity: "unknown",
        message: "Artnet did not report an outcome in time",
        attempted_value: null,
        retryable: false,
      }),
    ])

    expect(result).toMatchObject({
      field: null,
      code: "outcome_unknown",
      severity: "UNKNOWN",
      attemptedValue: null,
      isRetryable: false,
    })
  })

  it("names the image a warning is about", async () => {
    const [result] = await pushIssues([
      issue({
        field: "images",
        code: "image_too_small",
        severity: "warning",
        artnet_artwork_image_id: "image-row-id",
        attempted_value: null,
      }),
    ])

    expect(result).toMatchObject({
      field: "IMAGES",
      severity: "WARNING",
      artnetArtworkImageID: "image-row-id",
    })
  })

  it("reads an issue from a Gravity that does not say whether it can be retried as not retryable", async () => {
    const [result] = await pushIssues([issue({ retryable: undefined })])

    expect(result.isRetryable).toBe(false)
  })

  it("keeps every open issue", async () => {
    const result = await pushIssues([
      issue(),
      issue({
        id: "issue-2",
        field: "mediums",
        code: "unknown_medium_skipped",
      }),
    ])

    expect(result.map(({ internalID }) => internalID)).toEqual([
      "issue-id",
      "issue-2",
    ])
  })
})
