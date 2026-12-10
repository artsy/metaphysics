import { graphql } from "graphql"
import config from "config"
import gql from "lib/gql"
import { getExchangeMergedSchema } from "./testingUtils"

const mockDelegateToExchange = jest.fn()
jest.mock("lib/stitching/lib/delegateToSchema", () => {
  const actual = jest.requireActual("lib/stitching/lib/delegateToSchema")
  return {
    delegateToSchema: (options) =>
      options.fieldName === "commerceMyOrders" && !options.info?.mergeInfo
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
  line_items: [],
  submitted_offers: [],
  last_submitted_offer: null,
}

const buildContext = (overrides = {}) => ({
  userID: "user-id",
  meOrdersLoader: jest.fn().mockResolvedValue({
    body: [restOrder],
    headers: { "x-total-count": "1" },
  }),
  ...overrides,
})

const runQuery = async (source: string, context) => {
  const schema = await getExchangeMergedSchema()
  return graphql({ schema, source, contextValue: context })
}

const myOrdersQuery = (args: string, fields = "code internalID") => gql`
  {
    commerceMyOrders(${args}) {
      totalCount
      edges {
        node {
          ${fields}
        }
      }
    }
  }
`

describe("commerceMyOrders from Exchange REST", () => {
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

  it("serves the payment failure banner from me/orders", async () => {
    const context = buildContext()

    const result = await runQuery(
      myOrdersQuery("first: 10, filters: [PAYMENT_FAILED]"),
      context
    )

    expect(result.errors).toBeUndefined()
    expect(result.data!.commerceMyOrders).toEqual({
      totalCount: 1,
      edges: [{ node: { code: "B123", internalID: "order-id" } }],
    })
    expect(context.meOrdersLoader).toHaveBeenCalledWith({
      details: true,
      page: 1,
      payment_failed: true,
      size: 10,
      sort: "STATE_UPDATED_AT_DESC",
    })
    expect(mockDelegateToExchange).not.toHaveBeenCalled()
  })

  it("passes the sort, reversed for `last`", async () => {
    const context = buildContext()

    await runQuery(
      myOrdersQuery("last: 5, sort: STATE_EXPIRES_AT_ASC"),
      context
    )

    expect(context.meOrdersLoader).toHaveBeenCalledWith({
      details: true,
      page: 1,
      size: 5,
      sort: "STATE_EXPIRES_AT_DESC",
    })
  })

  it.each([
    ["first: 10, sort: UPDATED_AT_DESC", 10, "UPDATED_AT_DESC"],
    ["last: 5, sort: UPDATED_AT_DESC", 5, "UPDATED_AT_ASC"],
  ])("serves the updated-at sort (%s)", async (args, size, sort) => {
    const context = buildContext()

    const result = await runQuery(myOrdersQuery(args), context)

    expect(result.errors).toBeUndefined()
    expect(context.meOrdersLoader).toHaveBeenCalledWith({
      details: true,
      page: 1,
      size,
      sort,
    })
    expect(mockDelegateToExchange).not.toHaveBeenCalled()
  })

  it("serves Me.orders the same way", async () => {
    const context = buildContext({
      meLoader: jest.fn().mockResolvedValue({ id: "user-id" }),
    })

    const result = await runQuery(
      gql`
        {
          me {
            orders(first: 10) {
              totalCount
            }
          }
        }
      `,
      context
    )

    expect(result.errors).toBeUndefined()
    expect((result.data!.me as any).orders).toEqual({ totalCount: 1 })
    expect(context.meOrdersLoader).toHaveBeenCalledWith({
      details: true,
      page: 1,
      size: 10,
      sort: "STATE_UPDATED_AT_DESC",
    })
    expect(mockDelegateToExchange).not.toHaveBeenCalled()
  })

  it("throws other REST errors without falling back", async () => {
    const context = buildContext({
      meOrdersLoader: jest
        .fn()
        .mockRejectedValue(
          Object.assign(new Error("Bad Gateway"), { statusCode: 502 })
        ),
    })

    const result = await runQuery(myOrdersQuery("first: 10"), context)

    expect(result.errors?.[0].message).toEqual("Bad Gateway")
    expect(mockDelegateToExchange).not.toHaveBeenCalled()
  })

  describe("stays on Exchange GraphQL", () => {
    it.each([
      ["states", "first: 10, states: [SUBMITTED]"],
      ["mode", "first: 10, mode: BUY"],
      ["sellerId", `first: 10, sellerId: "partner-id"`],
      ["cursors", `first: 10, after: "cursor"`],
    ])("for %s", async (_name, args) => {
      const context = buildContext()

      await runQuery(myOrdersQuery(args), context)

      expect(context.meOrdersLoader).not.toHaveBeenCalled()
      expect(mockDelegateToExchange).toHaveBeenCalled()
    })

    it("for fields REST doesn't map", async () => {
      const context = buildContext()

      await runQuery(myOrdersQuery("first: 10", "commissionRate"), context)

      expect(context.meOrdersLoader).not.toHaveBeenCalled()
      expect(mockDelegateToExchange).toHaveBeenCalled()
    })

    it("when me/orders 404s", async () => {
      const context = buildContext({
        meOrdersLoader: jest
          .fn()
          .mockRejectedValue(
            Object.assign(new Error("Not Found"), { statusCode: 404 })
          ),
      })

      await runQuery(myOrdersQuery("first: 10"), context)

      expect(context.meOrdersLoader).toHaveBeenCalled()
      expect(mockDelegateToExchange).toHaveBeenCalled()
    })

    it("when the flag is off", async () => {
      config.EXCHANGE_REST_READS = false
      const context = buildContext()

      await runQuery(myOrdersQuery("first: 10"), context)

      expect(context.meOrdersLoader).not.toHaveBeenCalled()
      expect(mockDelegateToExchange).toHaveBeenCalled()
    })
  })
})
