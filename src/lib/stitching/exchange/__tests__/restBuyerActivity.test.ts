import { graphql } from "graphql"
import config from "config"
import gql from "lib/gql"
import { getExchangeMergedSchema } from "./testingUtils"

const mockDelegateToExchange = jest.fn()
jest.mock("lib/stitching/lib/delegateToSchema", () => {
  const actual = jest.requireActual("lib/stitching/lib/delegateToSchema")
  return {
    delegateToSchema: (options) =>
      options.fieldName === "commerceBuyerActivity" && !options.info?.mergeInfo
        ? mockDelegateToExchange(options)
        : actual.delegateToSchema(options),
  }
})

const notFound = Object.assign(new Error("Not Found"), { statusCode: 404 })

const runQuery = async (args: string, context) => {
  const schema = await getExchangeMergedSchema()
  return graphql({
    schema,
    source: gql`
      {
        commerceBuyerActivity(${args}) {
          totalPurchases
        }
      }
    `,
    contextValue: context,
  })
}

describe("commerceBuyerActivity from Exchange REST", () => {
  const originalFlag = config.EXCHANGE_REST_READS

  beforeAll(() => {
    // The cached schema only gets the REST resolver when built with the flag on
    config.EXCHANGE_REST_READS = true
  })

  beforeEach(() => {
    config.EXCHANGE_REST_READS = true
    mockDelegateToExchange.mockReset().mockResolvedValue({ totalPurchases: 7 })
  })

  afterAll(() => {
    config.EXCHANGE_REST_READS = originalFlag
  })

  it("serves it from buyers/:id/activity", async () => {
    const buyerActivityLoader = jest
      .fn()
      .mockResolvedValue({ total_purchases: 3 })

    const result = await runQuery(`buyerId: "buyer-id"`, {
      buyerActivityLoader,
    })

    expect(result.errors).toBeUndefined()
    expect(result.data!.commerceBuyerActivity).toEqual({ totalPurchases: 3 })
    expect(buyerActivityLoader).toHaveBeenCalledWith("buyer-id", {})
    expect(mockDelegateToExchange).not.toHaveBeenCalled()
  })

  it("uses the app token loader for backend apps without a user", async () => {
    const appBuyerActivityLoader = jest
      .fn()
      .mockResolvedValue({ total_purchases: 4 })

    const result = await runQuery(`buyerId: "buyer-id"`, {
      appBuyerActivityLoader,
    })

    expect(result.data!.commerceBuyerActivity).toEqual({ totalPurchases: 4 })
    expect(appBuyerActivityLoader).toHaveBeenCalledWith("buyer-id", {})
    expect(mockDelegateToExchange).not.toHaveBeenCalled()
  })

  it("throws app token errors other than 404, like a rejected token", async () => {
    const appBuyerActivityLoader = jest
      .fn()
      .mockRejectedValue(
        Object.assign(new Error("Forbidden"), { statusCode: 403 })
      )

    const result = await runQuery(`buyerId: "buyer-id"`, {
      appBuyerActivityLoader,
    })

    expect(result.errors?.[0].message).toEqual("Forbidden")
    expect(mockDelegateToExchange).not.toHaveBeenCalled()
  })

  it("prefers the user's loader", async () => {
    const buyerActivityLoader = jest
      .fn()
      .mockResolvedValue({ total_purchases: 3 })
    const appBuyerActivityLoader = jest.fn()

    await runQuery(`buyerId: "buyer-id"`, {
      appBuyerActivityLoader,
      buyerActivityLoader,
    })

    expect(buyerActivityLoader).toHaveBeenCalled()
    expect(appBuyerActivityLoader).not.toHaveBeenCalled()
  })

  it("passes the seller", async () => {
    const buyerActivityLoader = jest
      .fn()
      .mockResolvedValue({ total_purchases: 2 })

    await runQuery(`buyerId: "buyer-id", sellerId: "partner-id"`, {
      buyerActivityLoader,
    })

    expect(buyerActivityLoader).toHaveBeenCalledWith("buyer-id", {
      seller_id: "partner-id",
    })
  })

  it("stays on Exchange GraphQL when REST 404s", async () => {
    const buyerActivityLoader = jest.fn().mockRejectedValue(notFound)

    const result = await runQuery(`buyerId: "buyer-id"`, {
      buyerActivityLoader,
    })

    expect(result.data!.commerceBuyerActivity).toEqual({ totalPurchases: 7 })
    expect(mockDelegateToExchange).toHaveBeenCalledWith(
      expect.objectContaining({ args: { buyerId: "buyer-id" } })
    )
  })

  it("stays on Exchange GraphQL when the flag is off", async () => {
    config.EXCHANGE_REST_READS = false
    const buyerActivityLoader = jest.fn()

    await runQuery(`buyerId: "buyer-id"`, { buyerActivityLoader })

    expect(buyerActivityLoader).not.toHaveBeenCalled()
    expect(mockDelegateToExchange).toHaveBeenCalled()
  })

  it("throws other REST errors", async () => {
    const buyerActivityLoader = jest
      .fn()
      .mockRejectedValue(
        Object.assign(new Error("Bad Gateway"), { statusCode: 502 })
      )

    const result = await runQuery(`buyerId: "buyer-id"`, {
      buyerActivityLoader,
    })

    expect(result.errors?.[0].message).toEqual("Bad Gateway")
    expect(mockDelegateToExchange).not.toHaveBeenCalled()
  })
})
