import { runAuthenticatedQuery } from "schema/v2/test/utils"
import { HTTPError } from "lib/HTTPError"

const purchase = {
  id: "purchase-1",
  crm_contact_id: "contact-1",
  partner_id: "partner-1",
  artwork_id: "artwork-1",
  edition_set_id: null,
  sale_price_minor: 3000000000,
  currency: "USD",
  list_price_minor: null,
  sold_on: "2026-12-01",
  sold_by_user_id: "user-1",
  notes: "Paid in full",
  source: "manual",
  source_id: null,
  voided_at: null,
}

describe("crmPurchase", () => {
  it("returns a purchase", async () => {
    const crmPurchaseLoader = jest.fn().mockResolvedValue(purchase)

    const result = await runAuthenticatedQuery(
      `{
        crmPurchase(id: "purchase-1") {
          internalID
          artworkID
          salePriceMinor
          listPriceMinor
          currency
          soldOn
          soldBy
          source
          voidedAt
        }
      }`,
      { crmPurchaseLoader }
    )

    expect(crmPurchaseLoader).toHaveBeenCalledWith("purchase-1")
    expect(result).toEqual({
      crmPurchase: {
        internalID: "purchase-1",
        artworkID: "artwork-1",
        salePriceMinor: 3000000000,
        listPriceMinor: null,
        currency: "USD",
        soldOn: "2026-12-01",
        soldBy: "user-1",
        source: "MANUAL",
        voidedAt: null,
      },
    })
  })
})

describe("crmPurchasesConnection", () => {
  it("passes params to the loader and loads the page’s artworks at once", async () => {
    const crmPurchasesLoader = jest.fn().mockResolvedValue({
      body: [
        purchase,
        { ...purchase, id: "purchase-2", artwork_id: "artwork-2" },
      ],
      headers: { "x-total-count": "2" },
    })
    const partnerArtworksAllLoader = jest.fn().mockResolvedValue({
      body: [
        { _id: "artwork-1", id: "one", title: "One" },
        { _id: "artwork-2", id: "two", title: "Two" },
      ],
    })

    const result = await runAuthenticatedQuery(
      `{
        crmPurchasesConnection(crmContactID: "contact-1", artworkID: "artwork-1", sort: SOLD_ON_ASC, first: 5) {
          totalCount
          edges { node { internalID artwork { title } } }
        }
      }`,
      { crmPurchasesLoader, partnerArtworksAllLoader }
    )

    expect(crmPurchasesLoader).toHaveBeenCalledWith({
      artwork_id: "artwork-1",
      crm_contact_id: "contact-1",
      sort: "sold_on",
      total_count: true,
      size: 5,
      offset: 0,
    })
    expect(partnerArtworksAllLoader).toHaveBeenCalledTimes(1)
    expect(partnerArtworksAllLoader).toHaveBeenCalledWith("partner-1", {
      artwork_id: ["artwork-1", "artwork-2"],
      include_non_artsy_listed: true,
      size: 2,
    })
    expect(result.crmPurchasesConnection).toEqual({
      totalCount: 2,
      edges: [
        { node: { internalID: "purchase-1", artwork: { title: "One" } } },
        { node: { internalID: "purchase-2", artwork: { title: "Two" } } },
      ],
    })
  })

  it("leaves the artwork null when it can’t be loaded", async () => {
    const crmPurchasesLoader = jest.fn().mockResolvedValue({
      body: [purchase],
      headers: { "x-total-count": "1" },
    })
    const partnerArtworksAllLoader = jest
      .fn()
      .mockRejectedValue(new Error("boom"))

    const result = await runAuthenticatedQuery(
      `{
        crmPurchasesConnection(crmContactID: "contact-1", first: 5) {
          edges { node { internalID artwork { title } } }
        }
      }`,
      { crmPurchasesLoader, partnerArtworksAllLoader }
    )

    expect(result.crmPurchasesConnection.edges).toEqual([
      { node: { internalID: "purchase-1", artwork: null } },
    ])
  })
})

describe("CRM purchase mutations", () => {
  it("creates a purchase", async () => {
    const createCrmPurchaseLoader = jest.fn().mockResolvedValue(purchase)

    const result = await runAuthenticatedQuery(
      `mutation {
        createCRMPurchase(input: {
          crmContactID: "contact-1"
          artworkID: "artwork-1"
          salePriceMinor: 3000000000
          currency: "USD"
          soldOn: "2026-12-01"
        }) {
          crmPurchaseOrError {
            ... on CreateCRMPurchaseSuccess { crmPurchase { internalID currency } }
          }
        }
      }`,
      { createCrmPurchaseLoader }
    )

    expect(createCrmPurchaseLoader).toHaveBeenCalledWith({
      artwork_id: "artwork-1",
      crm_contact_id: "contact-1",
      currency: "USD",
      edition_set_id: undefined,
      list_price_minor: undefined,
      notes: undefined,
      sale_price_minor: 3000000000,
      sold_by_user_id: undefined,
      sold_on: "2026-12-01",
    })
    expect(result.createCRMPurchase.crmPurchaseOrError).toEqual({
      crmPurchase: { internalID: "purchase-1", currency: "USD" },
    })
  })

  it("updates a purchase, passing null to clear optional fields", async () => {
    const updateCrmPurchaseLoader = jest.fn().mockResolvedValue(purchase)

    await runAuthenticatedQuery(
      `mutation {
        updateCRMPurchase(input: { id: "purchase-1", listPriceMinor: null, soldBy: null }) {
          crmPurchaseOrError { __typename }
        }
      }`,
      { updateCrmPurchaseLoader }
    )

    expect(updateCrmPurchaseLoader).toHaveBeenCalledWith(
      "purchase-1",
      expect.objectContaining({ list_price_minor: null, sold_by_user_id: null })
    )
  })

  it("deletes a purchase", async () => {
    const deleteCrmPurchaseLoader = jest.fn().mockResolvedValue(purchase)

    const result = await runAuthenticatedQuery(
      `mutation {
        deleteCRMPurchase(input: { id: "purchase-1" }) {
          crmPurchaseOrError {
            ... on DeleteCRMPurchaseSuccess { crmPurchase { internalID } }
          }
        }
      }`,
      { deleteCrmPurchaseLoader }
    )

    expect(deleteCrmPurchaseLoader).toHaveBeenCalledWith("purchase-1")
    expect(result.deleteCRMPurchase.crmPurchaseOrError).toEqual({
      crmPurchase: { internalID: "purchase-1" },
    })
  })

  it("returns a failure when Gravity rejects the purchase", async () => {
    const createCrmPurchaseLoader = jest
      .fn()
      .mockRejectedValue(
        new HTTPError(
          'https://gravity/crm_purchase - {"type":"param_error","message":"Artwork must be one of the partner\'s artworks"}',
          400,
          '{"type":"param_error","message":"Artwork must be one of the partner\'s artworks"}'
        )
      )

    const result = await runAuthenticatedQuery(
      `mutation {
        createCRMPurchase(input: {
          crmContactID: "contact-1"
          artworkID: "other"
          salePriceMinor: 100
          currency: "USD"
          soldOn: "2026-12-01"
        }) {
          crmPurchaseOrError {
            ... on CreateCRMPurchaseFailure { mutationError { message } }
          }
        }
      }`,
      { createCrmPurchaseLoader }
    )

    expect(result.createCRMPurchase.crmPurchaseOrError.mutationError).toEqual({
      message: expect.stringContaining("Artwork"),
    })
  })
})
