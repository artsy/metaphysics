import { graphql } from "graphql"
import gql from "lib/gql"
import { getExchangeMergedSchema } from "./testingUtils"

const restOrder = {
  id: "order-id",
  code: "B123",
  mode: "buy",
  created_at: "2026-11-01T10:00:00Z",
  currency_code: "USD",
  source: "artwork_page",
  payment_method: "credit card",
  state: "submitted",
  state_updated_at: "2026-11-02T10:00:00Z",
  updated_at: "2026-11-03T10:00:00Z",
  display_state: "submitted",
  buyer_id: "user-id",
  buyer_type: "user",
  seller_id: "partner-id",
  seller_type: "gallery",
  fulfillment_type: "pickup",
  buyer_phone_number: "555-555-5555",
  items_total_cents: 100000,
  buyer_total_cents: 103734,
  seller_total_cents: 90000,
  credit_card_id: "credit-card-id",
  line_items: [],
  submitted_offers: [],
  last_submitted_offer: null,
}

const notFound = Object.assign(new Error("Not Found"), { statusCode: 404 })

const buildContext = (overrides = {}) => ({
  userID: "user-id",
  creditCardLoader: jest
    .fn()
    .mockResolvedValue({ id: "credit-card-id", last_digits: "4242" }),
  meOrderLoader: jest.fn().mockResolvedValue(restOrder),
  sellerOrderLoader: jest.fn().mockResolvedValue(restOrder),
  ...overrides,
})

const runQuery = async (source: string, context) => {
  const schema = await getExchangeMergedSchema()
  return graphql({ schema, source, contextValue: context })
}

const orderQuery = (fields: string, args = `id: "order-id"`) => gql`
  {
    commerceOrder(${args}) {
      ${fields}
    }
  }
`

describe("commerceOrder from Exchange REST", () => {
  it("serves the seller from seller/orders/:id", async () => {
    const context = buildContext()

    const result = await runQuery(
      orderQuery(`
        internalID
        code
        state
        displayState
        sellerTotal(precision: 2)
      `),
      context
    )

    expect(result.errors).toBeUndefined()
    expect(result.data!.commerceOrder).toEqual({
      internalID: "order-id",
      code: "B123",
      state: "SUBMITTED",
      displayState: "SUBMITTED",
      sellerTotal: "$900.00",
    })
    expect(context.sellerOrderLoader).toHaveBeenCalledWith("order-id")
    expect(context.meOrderLoader).not.toHaveBeenCalled()
  })

  it("serves the buyer from me/orders/:id when the seller route doesn't find it", async () => {
    const context = buildContext({
      sellerOrderLoader: jest.fn().mockRejectedValue(notFound),
    })

    const result = await runQuery(orderQuery("internalID state"), context)

    expect(result.errors).toBeUndefined()
    expect(result.data!.commerceOrder).toEqual({
      internalID: "order-id",
      state: "SUBMITTED",
    })
    expect(context.meOrderLoader).toHaveBeenCalledWith("order-id", {
      details: true,
    })
  })

  it("skips the seller route for buyer-only fields", async () => {
    const context = buildContext()

    const result = await runQuery(
      orderQuery(`
        internalID
        creditCard {
          lastDigits
        }
      `),
      context
    )

    expect(result.errors).toBeUndefined()
    expect(result.data!.commerceOrder).toEqual({
      internalID: "order-id",
      creditCard: { lastDigits: "4242" },
    })
    expect(context.sellerOrderLoader).not.toHaveBeenCalled()
    expect(context.meOrderLoader).toHaveBeenCalled()
  })

  it("serves the buyer's last offer from me/orders/:id", async () => {
    const context = buildContext({
      sellerOrderLoader: jest.fn().mockRejectedValue(notFound),
      meOrderLoader: jest.fn().mockResolvedValue({
        ...restOrder,
        mode: "offer",
        my_last_offer: {
          id: "offer-id",
          amount_cents: 80000,
          currency_code: "USD",
          from_id: "user-id",
          from_type: "user",
          submitted_at: null,
        },
      }),
    })

    const result = await runQuery(
      orderQuery(`
        internalID
        ... on CommerceOfferOrder {
          myLastOffer {
            internalID
            amountCents
          }
        }
      `),
      context
    )

    expect(result.errors).toBeUndefined()
    expect(result.data!.commerceOrder).toEqual({
      internalID: "order-id",
      myLastOffer: { internalID: "offer-id", amountCents: 80000 },
    })
  })

  it("serves a null myLastOffer from the seller route", async () => {
    const context = buildContext({
      sellerOrderLoader: jest.fn().mockResolvedValue({
        ...restOrder,
        mode: "offer",
        commission_rate: 0.1,
      }),
    })

    const result = await runQuery(
      orderQuery(`
        commissionRate
        ... on CommerceOfferOrder {
          myLastOffer {
            internalID
          }
        }
      `),
      context
    )

    expect(result.errors).toBeUndefined()
    expect(result.data!.commerceOrder).toEqual({
      commissionRate: 0.1,
      myLastOffer: null,
    })
    expect(context.meOrderLoader).not.toHaveBeenCalled()
  })

  it("requests identity verification only when it's selected", async () => {
    const context = buildContext({
      meOrderLoader: jest.fn().mockResolvedValue({
        ...restOrder,
        require_identity_verification: true,
      }),
    })

    const result = await runQuery(
      orderQuery("requireIdentityVerification"),
      context
    )

    expect(result.errors).toBeUndefined()
    expect(result.data!.commerceOrder).toEqual({
      requireIdentityVerification: true,
    })
    expect(context.meOrderLoader).toHaveBeenCalledWith("order-id", {
      details: true,
      identity_verification: true,
    })
  })

  it("errors with not found when neither route returns the order", async () => {
    const context = buildContext({
      meOrderLoader: jest.fn().mockRejectedValue(notFound),
      sellerOrderLoader: jest.fn().mockRejectedValue(notFound),
    })

    const result = await runQuery(orderQuery("internalID"), context)

    expect(context.sellerOrderLoader).toHaveBeenCalled()
    expect(context.meOrderLoader).toHaveBeenCalled()
    expect(result.errors?.[0].message).toMatch(
      "commerceOrder order-id not found"
    )
  })

  it("errors with not found for seller-only fields the seller route doesn't find, without trying the buyer's", async () => {
    const context = buildContext({
      sellerOrderLoader: jest.fn().mockRejectedValue(notFound),
    })

    const result = await runQuery(orderQuery("internalID sellerTotal"), context)

    expect(context.sellerOrderLoader).toHaveBeenCalled()
    expect(context.meOrderLoader).not.toHaveBeenCalled()
    expect(result.errors?.[0].message).toMatch(
      "commerceOrder order-id not found"
    )
  })

  describe("isn't served from REST", () => {
    it("for lookups by code", async () => {
      const context = buildContext()

      const result = await runQuery(
        orderQuery("internalID", `code: "B123"`),
        context
      )

      expect(context.sellerOrderLoader).not.toHaveBeenCalled()
      expect(context.meOrderLoader).not.toHaveBeenCalled()
      expect(result.errors?.[0].message).toMatch(
        "couldn't be served from Exchange REST"
      )
    })

    it("for fields REST doesn't map", async () => {
      const context = buildContext()

      const result = await runQuery(
        orderQuery("internalID orderUpdateState"),
        context
      )

      expect(context.sellerOrderLoader).not.toHaveBeenCalled()
      expect(context.meOrderLoader).not.toHaveBeenCalled()
      expect(result.errors?.[0].message).toMatch(
        "couldn't be served from Exchange REST"
      )
    })
  })

  it("throws other REST errors, like an unexpected GraphQL error", async () => {
    const context = buildContext({
      sellerOrderLoader: jest
        .fn()
        .mockRejectedValue(
          Object.assign(new Error("Bad Gateway"), { statusCode: 502 })
        ),
    })

    const result = await runQuery(orderQuery("internalID"), context)

    expect(result.errors?.[0].message).toEqual("Bad Gateway")
  })
})
