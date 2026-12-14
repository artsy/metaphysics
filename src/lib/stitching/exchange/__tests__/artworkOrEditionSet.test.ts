import gql from "lib/gql"
import { runQuery } from "schema/v2/test/utils"
import { ResolverContext } from "types/graphql"

const restOrder = (editionSetId: string | null = null) => ({
  id: "order-id",
  mode: "buy",
  state: "submitted",
  currency_code: "USD",
  line_items: [
    {
      id: "line-item-id",
      artwork_id: "541324567261693f97790b00",
      edition_set_id: editionSetId,
      list_price_cents: 420000,
      quantity: 1,
    },
  ],
})

describe("artworkOrEditionSet", () => {
  const artwork = {
    price: "$3,000",
    display_price_range: false,
    edition_sets: [
      {
        id: "abc123",
        price: "$5,000",
        display_price_range: false,
      },
    ],
  }

  const artworkLoader = jest.fn().mockResolvedValue(artwork)
  const meOrderLoader = jest.fn().mockResolvedValue(restOrder())

  const context: Partial<ResolverContext> = {
    artworkLoader,
    meOrderLoader,
  }
  const query = gql`
    query {
      commerceOrder(id: "order-id") {
        lineItems {
          edges {
            node {
              artworkOrEditionSet {
                __typename
                ... on Artwork {
                  price
                  displayPriceRange
                }
                ... on EditionSet {
                  price
                  displayPriceRange
                }
              }
            }
          }
        }
      }
    }
  `

  it("returns the price when the line item is not an edition set", async () => {
    const result = await runQuery(query, context)
    expect(
      result.commerceOrder.lineItems.edges[0].node.artworkOrEditionSet.price
    ).toEqual("$3,000")

    expect(
      result.commerceOrder.lineItems.edges[0].node.artworkOrEditionSet
        .displayPriceRange
    ).toEqual(false)
  })

  it("returns the price when the line item is a single edition set", async () => {
    meOrderLoader.mockResolvedValueOnce(restOrder("abc123"))
    const result = await runQuery(query, context)
    expect(
      result.commerceOrder.lineItems.edges[0].node.artworkOrEditionSet.price
    ).toEqual("$5,000")

    expect(
      result.commerceOrder.lineItems.edges[0].node.artworkOrEditionSet
        .displayPriceRange
    ).toEqual(false)
  })

  it("returns the price when the line item is an edition set of multiple", async () => {
    meOrderLoader.mockResolvedValueOnce(restOrder("abc123"))

    artworkLoader.mockResolvedValueOnce({
      price: "$3,000 - 10,000",
      edition_sets: [
        {
          id: "abc123",
          price: "$3,000",
          display_price_range: false,
        },
        {
          id: "hello",
          price: "$10,000",
          display_price_range: false,
        },
      ],
    })

    const result = await runQuery(query, context)
    expect(
      result.commerceOrder.lineItems.edges[0].node.artworkOrEditionSet.price
    ).toEqual("$3,000")

    expect(
      result.commerceOrder.lineItems.edges[0].node.artworkOrEditionSet
        .displayPriceRange
    ).toEqual(false)
  })

  it("doesn't fail if the edition set no longer exists", async () => {
    meOrderLoader.mockResolvedValueOnce(restOrder("abc123"))

    artworkLoader.mockResolvedValueOnce({
      price: "$3,000 - 10,000",
      edition_sets: [
        {
          id: "nomatch1",
          price: "$3,000",
        },
        {
          id: "nomatch2",
          price: "$10,000",
        },
      ],
    })

    const result = await runQuery(query, context)
    expect(
      result.commerceOrder.lineItems.edges[0].node.artworkOrEditionSet
    ).toEqual(null)
  })
})
