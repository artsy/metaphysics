import { graphql } from "graphql"
import gql from "lib/gql"
import { getExchangeMergedSchema } from "./testingUtils"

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

  it("errors when REST 404s", async () => {
    const buyerActivityLoader = jest.fn().mockRejectedValue(notFound)

    const result = await runQuery(`buyerId: "buyer-id"`, {
      buyerActivityLoader,
    })

    expect(result.data!.commerceBuyerActivity).toBeNull()
    expect(result.errors?.[0].message).toMatch(
      "commerceBuyerActivity couldn't be served from Exchange REST"
    )
  })

  it("errors without a token", async () => {
    const result = await runQuery(`buyerId: "buyer-id"`, {})

    expect(result.errors?.[0].message).toMatch(
      "commerceBuyerActivity couldn't be served from Exchange REST"
    )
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
  })
})
