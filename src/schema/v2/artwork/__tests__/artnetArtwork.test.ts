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

describe("CatalogArtwork.artnetArtwork.drift", () => {
  const mockArtworkWithDrift = (value) => () =>
    Promise.resolve({
      id: "some-artwork",
      _id: "artwork-internal-id",
      catalog_artwork: {
        id: "catalog-artwork-id",
        artnet_artwork: { id: "artnet-artwork-id", drift: value },
      },
    })

  const query = gql`
    {
      artwork(id: "some-artwork") {
        catalogArtwork {
          artnetArtwork {
            drift {
              issues {
                fields
                actionType
                pushTaskID
                messages
                gaveUp
                unconfirmed
              }
            }
          }
        }
      }
    }
  `

  const drift = async (value) => {
    const data = await runQuery(query, {
      artworkLoader: mockArtworkWithDrift(value),
    })
    return data.artwork.catalogArtwork.artnetArtwork.drift
  }

  const issue = (overrides = {}) => ({
    fields: ["mediums"],
    action_type: "Edit",
    push_task_id: "push-task-id",
    messages: ["Artnet could not take that medium"],
    gave_up: false,
    unconfirmed: false,
    occurred_at: "2026-12-02T12:00:00Z",
    ...overrides,
  })

  it("is null for an artwork whose pushes all landed", async () => {
    expect(await drift(null)).toBeNull()
  })

  it("reports which fields are outstanding and what Artnet said", async () => {
    expect(await drift({ issues: [issue()] })).toEqual({
      issues: [
        {
          fields: ["mediums"],
          actionType: "Edit",
          pushTaskID: "push-task-id",
          messages: ["Artnet could not take that medium"],
          gaveUp: false,
          unconfirmed: false,
        },
      ],
    })
  })

  it("reads absent lists as empty", async () => {
    const result = await drift({
      issues: [issue({ fields: null, messages: null })],
    })

    expect(result.issues[0]).toMatchObject({ fields: [], messages: [] })
  })

  // gaveUp and unconfirmed are the difference between a bad outcome and no outcome.
  it("reports that the outcome is unknown when Gravity stopped asking", async () => {
    const result = await drift({
      issues: [
        issue({
          messages: ["Artnet did not report an outcome in time"],
          gave_up: true,
        }),
      ],
    })

    expect(result.issues[0].gaveUp).toBe(true)
  })

  it("reports a push Artnet never answered for as unconfirmed", async () => {
    const result = await drift({
      issues: [issue({ messages: [], unconfirmed: true })],
    })

    expect(result.issues[0]).toMatchObject({ unconfirmed: true, messages: [] })
  })

  it("keeps one entry per push, carrying every field that push sent", async () => {
    const result = await drift({
      issues: [issue({ fields: ["price", "title"] })],
    })

    expect(result.issues).toHaveLength(1)
    expect(result.issues[0].fields).toEqual(["price", "title"])
  })

  it("reads an artwork with no issues as an empty list", async () => {
    expect(await drift({ issues: null })).toEqual({ issues: [] })
  })
})
