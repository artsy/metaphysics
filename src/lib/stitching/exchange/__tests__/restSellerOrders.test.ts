import { graphql } from "graphql"
import config from "config"
import gql from "lib/gql"
import { getExchangeMergedSchema } from "./testingUtils"

const mockDelegateToExchange = jest.fn()
jest.mock("lib/stitching/lib/delegateToSchema", () => {
  const actual = jest.requireActual("lib/stitching/lib/delegateToSchema")
  return {
    delegateToSchema: (options) =>
      options.fieldName === "commerceOrders" && !options.info?.mergeInfo
        ? mockDelegateToExchange(options)
        : actual.delegateToSchema(options),
  }
})

const restOrder = {
  id: "order-id",
  code: "B123",
  mode: "buy",
  created_at: "2026-11-01T10:00:00Z",
  currency_code: "USD",
  state: "submitted",
  buyer_id: "user-id",
  buyer_type: "user",
  seller_id: "partner-id",
  seller_type: "gallery",
  seller_total_cents: 90000,
  line_items: [],
  submitted_offers: [],
  last_submitted_offer: null,
}

const cursor = (position: number) =>
  Buffer.from(String(position)).toString("base64url")

const buildContext = (overrides = {}) => ({
  userID: "user-id",
  conversationLoader: jest.fn().mockResolvedValue({ id: "conversation-id" }),
  partnerOrdersLoader: jest.fn().mockResolvedValue({
    body: [restOrder],
    headers: { "x-total-count": "25" },
  }),
  ...overrides,
})

const runQuery = async (source: string, context) => {
  const schema = await getExchangeMergedSchema()
  return graphql({ schema, source, contextValue: context })
}

const ordersQuery = (args: string, fields = "code internalID state") => gql`
  {
    commerceOrders(${args}) {
      totalCount
      pageInfo {
        hasNextPage
        hasPreviousPage
      }
      edges {
        cursor
        node {
          ${fields}
        }
      }
    }
  }
`

const restParams = (overrides = {}) => ({
  details: true,
  page: 1,
  size: 10,
  sort: "STATE_UPDATED_AT_DESC",
  state: "SUBMITTED",
  ...overrides,
})

describe("seller commerceOrders from Exchange REST", () => {
  const originalFlag = config.EXCHANGE_REST_READS

  beforeAll(() => {
    // The cached schema only gets the REST resolver when built with the flag on
    config.EXCHANGE_REST_READS = true
  })

  beforeEach(() => {
    config.EXCHANGE_REST_READS = true
    mockDelegateToExchange.mockReset().mockResolvedValue(null)
  })

  afterAll(() => {
    config.EXCHANGE_REST_READS = originalFlag
  })

  it("serves commerceOrders from partners/:id/orders", async () => {
    const context = buildContext()

    const result = await runQuery(
      ordersQuery(
        `sellerId: "partner-id", states: [SUBMITTED], first: 10`,
        "code internalID state sellerTotal(precision: 2)"
      ),
      context
    )

    expect(result.errors).toBeUndefined()
    expect(result.data!.commerceOrders).toEqual({
      totalCount: 25,
      pageInfo: { hasNextPage: true, hasPreviousPage: false },
      edges: [
        {
          cursor: "MQ",
          node: {
            code: "B123",
            internalID: "order-id",
            state: "SUBMITTED",
            sellerTotal: "$900.00",
          },
        },
      ],
    })
    expect(context.partnerOrdersLoader).toHaveBeenCalledWith(
      "partner-id",
      restParams()
    )
    expect(mockDelegateToExchange).not.toHaveBeenCalled()
  })

  it("pages with an after cursor on a page boundary", async () => {
    const context = buildContext()

    const result = await runQuery(
      ordersQuery(
        `sellerId: "partner-id", states: [SUBMITTED, APPROVED], first: 10, after: "${cursor(
          10
        )}", sort: STATE_EXPIRES_AT_ASC`
      ),
      context
    )

    expect(result.errors).toBeUndefined()
    expect((result.data!.commerceOrders as any).pageInfo).toEqual({
      hasNextPage: true,
      hasPreviousPage: true,
    })
    expect((result.data!.commerceOrders as any).edges[0].cursor).toEqual(
      cursor(11)
    )
    expect(context.partnerOrdersLoader).toHaveBeenCalledWith(
      "partner-id",
      restParams({
        page: 2,
        sort: "STATE_EXPIRES_AT_ASC",
        state: "SUBMITTED,APPROVED",
      })
    )
  })

  it("serves a seller's orders without states, limited to partner-visible ones", async () => {
    const context = buildContext({
      artworkLoader: jest.fn().mockResolvedValue({
        _id: "artwork-id",
        title: "Untitled",
        artist_names: "Artist",
      }),
      partnerOrdersLoader: jest.fn().mockResolvedValue({
        body: [
          {
            ...restOrder,
            commission_fee_cents: 10000,
            fulfillment_type: "ship",
            shipping_country: "US",
            line_items: [
              {
                id: "line-item-id",
                artwork_id: "artwork-id",
                list_price_cents: 100000,
                quantity: 1,
                currency_code: "USD",
              },
            ],
          },
        ],
        headers: { "x-total-count": "1" },
      }),
    })

    const result = await runQuery(
      gql`
        {
          commerceOrders(sellerId: "partner-id", first: 20) {
            totalCount
            pageInfo {
              hasNextPage
              endCursor
            }
            edges {
              node {
                internalID
                code
                state
                createdAt
                currencyCode
                buyerTotalCents
                sellerTotalCents
                commissionFeeCents
                itemsTotalCents
                shippingTotalCents
                taxTotalCents
                stateExpiresAt
                requestedFulfillment {
                  ... on CommerceShip {
                    country
                  }
                }
                lineItems {
                  edges {
                    node {
                      listPriceCents
                      quantity
                      artwork {
                        internalID
                        title
                      }
                    }
                  }
                }
              }
            }
          }
        }
      `,
      context
    )

    expect(result.errors).toBeUndefined()
    expect((result.data!.commerceOrders as any).edges[0].node).toMatchObject({
      internalID: "order-id",
      commissionFeeCents: 10000,
      requestedFulfillment: { country: "US" },
    })
    expect(context.partnerOrdersLoader).toHaveBeenCalledWith("partner-id", {
      details: true,
      page: 1,
      size: 20,
      sort: "STATE_UPDATED_AT_DESC",
    })
    expect(mockDelegateToExchange).not.toHaveBeenCalled()
  })

  it("serves commissionRate, myLastOffer and the updated-at sort", async () => {
    const context = buildContext({
      partnerOrdersLoader: jest.fn().mockResolvedValue({
        body: [
          {
            ...restOrder,
            mode: "offer",
            commission_rate: 0.1,
            my_last_offer: {
              id: "offer-id",
              amount_cents: 80000,
              from_id: "partner-id",
              from_participant: "seller",
              from_type: "gallery",
            },
          },
        ],
        headers: { "x-total-count": "1" },
      }),
    })

    const result = await runQuery(
      ordersQuery(
        `sellerId: "partner-id", first: 10, sort: UPDATED_AT_DESC`,
        `commissionRate
         ... on CommerceOfferOrder {
           myLastOffer {
             amountCents
             fromParticipant
             internalID
           }
         }`
      ),
      context
    )

    expect(result.errors).toBeUndefined()
    expect(mockDelegateToExchange).not.toHaveBeenCalled()
    expect(context.partnerOrdersLoader).toHaveBeenCalledWith(
      "partner-id",
      expect.objectContaining({ sort: "UPDATED_AT_DESC" })
    )
    expect((result.data!.commerceOrders as any).edges[0].node).toEqual({
      commissionRate: 0.1,
      myLastOffer: {
        amountCents: 80000,
        fromParticipant: "SELLER",
        internalID: "offer-id",
      },
    })
  })

  it("serves counts with first: 0", async () => {
    const context = buildContext()

    const result = await runQuery(
      gql`
        {
          commerceOrders(sellerId: "partner-id", state: SUBMITTED, first: 0) {
            totalCount
          }
        }
      `,
      context
    )

    expect(result.errors).toBeUndefined()
    expect(result.data!.commerceOrders).toEqual({ totalCount: 25 })
    expect(context.partnerOrdersLoader).toHaveBeenCalledWith(
      "partner-id",
      restParams({ size: 0 })
    )
  })

  it("serves a conversation's orders for the seller", async () => {
    const context = buildContext()

    const result = await runQuery(
      gql`
        {
          _do_not_use_conversation(id: "conversation-id") {
            orderConnection(
              sellerId: "partner-id"
              states: [APPROVED, FULFILLED]
              first: 10
            ) {
              edges {
                node {
                  internalID
                }
              }
            }
          }
        }
      `,
      context
    )

    expect(result.errors).toBeUndefined()
    expect(
      (result.data!._do_not_use_conversation as any).orderConnection.edges
    ).toEqual([{ node: { internalID: "order-id" } }])
    expect(context.partnerOrdersLoader).toHaveBeenCalledWith(
      "partner-id",
      restParams({
        impulse_conversation_id: "conversation-id",
        state: "APPROVED,FULFILLED",
      })
    )
  })

  describe("stays on Exchange GraphQL", () => {
    it.each([
      [
        "for states partners can't see",
        `sellerId: "partner-id", states: [PENDING], first: 10`,
      ],
      [
        "for a single canceled state",
        `sellerId: "partner-id", state: CANCELED, first: 10`,
      ],
      [
        "without a seller",
        `buyerId: "user-id", states: [SUBMITTED], first: 10`,
      ],
      [
        "with a buyer filter",
        `sellerId: "partner-id", buyerId: "user-id", states: [SUBMITTED], first: 10`,
      ],
      [
        "with a mode",
        `sellerId: "partner-id", states: [SUBMITTED], mode: BUY, first: 10`,
      ],
      [
        "for cursors off a page boundary",
        `sellerId: "partner-id", states: [SUBMITTED], first: 10, after: "${cursor(
          5
        )}"`,
      ],
      [
        "for before cursors",
        `sellerId: "partner-id", states: [SUBMITTED], first: 10, before: "${cursor(
          20
        )}"`,
      ],
    ])("%s", async (_name, args) => {
      const context = buildContext()

      await runQuery(ordersQuery(args), context)

      expect(context.partnerOrdersLoader).not.toHaveBeenCalled()
      expect(mockDelegateToExchange).toHaveBeenCalled()
    })

    it("for fields REST doesn't map", async () => {
      const context = buildContext()

      await runQuery(
        ordersQuery(
          `sellerId: "partner-id", states: [SUBMITTED]`,
          "orderUpdateState"
        ),
        context
      )

      expect(context.partnerOrdersLoader).not.toHaveBeenCalled()
      expect(mockDelegateToExchange).toHaveBeenCalled()
    })

    it("when REST 404s", async () => {
      const context = buildContext({
        partnerOrdersLoader: jest
          .fn()
          .mockRejectedValue(
            Object.assign(new Error("Not Found"), { statusCode: 404 })
          ),
      })

      await runQuery(
        ordersQuery(`sellerId: "partner-id", states: [SUBMITTED]`),
        context
      )

      expect(context.partnerOrdersLoader).toHaveBeenCalled()
      expect(mockDelegateToExchange).toHaveBeenCalledWith(
        expect.objectContaining({
          args: { sellerId: "partner-id", states: ["SUBMITTED"] },
        })
      )
    })

    it("when the flag is off", async () => {
      config.EXCHANGE_REST_READS = false
      const context = buildContext()

      await runQuery(
        ordersQuery(`sellerId: "partner-id", states: [SUBMITTED]`),
        context
      )

      expect(context.partnerOrdersLoader).not.toHaveBeenCalled()
      expect(mockDelegateToExchange).toHaveBeenCalled()
    })
  })

  it("throws other REST errors", async () => {
    const context = buildContext({
      partnerOrdersLoader: jest
        .fn()
        .mockRejectedValue(
          Object.assign(new Error("Bad Gateway"), { statusCode: 502 })
        ),
    })

    const result = await runQuery(
      ordersQuery(`sellerId: "partner-id", states: [SUBMITTED]`),
      context
    )

    expect(result.errors?.[0].message).toEqual("Bad Gateway")
    expect(mockDelegateToExchange).not.toHaveBeenCalled()
  })
})
