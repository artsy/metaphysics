import { runAuthenticatedQuery } from "schema/v2/test/utils"
import { ResolverContext } from "types/graphql"

const gravityContact = {
  id: "contact-1",
  partner_id: "partner-1",
  assigned_to_user_id: null,
  contact_type: "person",
  first_name: "Ada",
  last_name: "Lovelace",
  company: null,
  display_name: "Ada Lovelace",
  phone: "+44 20 7946 0958",
  normalized_phone: "+442079460958",
  status: "active",
  archived_at: null,
  categories: ["collector", "buyer"],
  notes: null,
  budget_min: "1000.0",
  budget_max: "5000.5",
  budget_currency: "USD",
  consented_at: "2026-11-01T10:00:00+00:00",
  custom_fields: [
    { name: "Interests", value: "Painting, Sculpture" },
    { name: "Fair", value: "Frieze" },
  ],
  emails: [
    {
      id: "email-1",
      crm_contact_id: "contact-1",
      partner_id: "partner-1",
      address: "ada@example.com",
      is_primary: true,
      bounced_at: null,
    },
  ],
  locations: [
    {
      id: "location-1",
      crm_contact_id: "contact-1",
      partner_id: "partner-1",
      country_code: "GB",
      city_name: "London",
      is_primary: true,
    },
  ],
}

describe("crmContact", () => {
  const query = `
    {
      crmContact(id: "contact-1") {
        internalID
        partnerID
        contactType
        displayName
        normalizedPhone
        status
        categories
        budgetMin
        budgetMax
        budgetCurrency
        consentedAt
        consentedOn: consentedAt(format: "YYYY-MM-DD")
        customFields {
          name
          value
        }
        emails {
          address
          isPrimary
        }
        locations {
          countryCode
          cityName
          isPrimary
        }
      }
    }
  `

  it("passes the id to the loader", async () => {
    const crmContactLoader = jest.fn().mockResolvedValue(gravityContact)

    await runAuthenticatedQuery(query, { crmContactLoader })

    expect(crmContactLoader).toHaveBeenCalledWith("contact-1")
  })

  it("returns the contact with its emails and locations", async () => {
    const crmContactLoader = jest.fn().mockResolvedValue(gravityContact)

    const result = await runAuthenticatedQuery(query, { crmContactLoader })

    expect(result).toEqual({
      crmContact: {
        internalID: "contact-1",
        partnerID: "partner-1",
        contactType: "PERSON",
        displayName: "Ada Lovelace",
        normalizedPhone: "+442079460958",
        status: "ACTIVE",
        categories: ["collector", "buyer"],
        budgetMin: 1000,
        budgetMax: 5000.5,
        budgetCurrency: "USD",
        consentedAt: "2026-11-01T10:00:00+00:00",
        consentedOn: "2026-11-01",
        customFields: [
          { name: "Interests", value: "Painting, Sculpture" },
          { name: "Fair", value: "Frieze" },
        ],
        emails: [{ address: "ada@example.com", isPrimary: true }],
        locations: [{ countryCode: "GB", cityName: "London", isPrimary: true }],
      },
    })
  })
})

describe("crmContact custom fields", () => {
  it("defaults to an empty list when Gravity leaves them out", async () => {
    const { custom_fields: _omitted, ...withoutCustomFields } = gravityContact
    const crmContactLoader = jest.fn().mockResolvedValue(withoutCustomFields)

    const result = await runAuthenticatedQuery(
      `{ crmContact(id: "contact-1") { customFields { name } } }`,
      { crmContactLoader }
    )

    expect(result.crmContact.customFields).toEqual([])
  })
})

describe("crmContactCustomFieldNames", () => {
  it("passes the partner and size to the loader", async () => {
    const crmContactCustomFieldNamesLoader = jest
      .fn()
      .mockResolvedValue(["Interests", "Frame preference"])

    const result = await runAuthenticatedQuery(
      `{ crmContactCustomFieldNames(partnerID: "partner-1", size: 10) }`,
      { crmContactCustomFieldNamesLoader }
    )

    expect(crmContactCustomFieldNamesLoader).toHaveBeenCalledWith({
      partner_id: "partner-1",
      size: 10,
    })
    expect(result.crmContactCustomFieldNames).toEqual([
      "Interests",
      "Frame preference",
    ])
  })

  it("omits unset arguments", async () => {
    const crmContactCustomFieldNamesLoader = jest.fn().mockResolvedValue([])

    await runAuthenticatedQuery(
      `{ crmContactCustomFieldNames(partnerID: "partner-1") }`,
      { crmContactCustomFieldNamesLoader }
    )

    expect(crmContactCustomFieldNamesLoader).toHaveBeenCalledWith({
      partner_id: "partner-1",
    })
  })
})

describe("crmContactsConnection", () => {
  const query = `
    {
      crmContactsConnection(
        partnerID: "partner-1"
        status: ARCHIVED
        categories: ["collector"]
        query: "ada"
        sort: DISPLAY_NAME_DESC
        first: 1
      ) {
        totalCount
        edges {
          node {
            internalID
            emails {
              address
            }
          }
        }
      }
    }
  `

  let context: Partial<ResolverContext>

  beforeEach(() => {
    context = {
      crmContactsLoader: jest.fn().mockResolvedValue({
        body: [gravityContact],
        headers: { "x-total-count": "1" },
      }),
    }
  })

  it("passes correct params to the loader", async () => {
    await runAuthenticatedQuery(query, context)

    expect(context.crmContactsLoader as jest.Mock).toHaveBeenCalledWith({
      partner_id: "partner-1",
      status: "archived",
      categories: ["collector"],
      q: "ada",
      sort: "-display_name",
      total_count: true,
      size: 1,
      offset: 0,
    })
  })

  it("maps the creation date sort to the loader", async () => {
    await runAuthenticatedQuery(
      `{
        crmContactsConnection(
          partnerID: "partner-1"
          sort: CREATED_AT_DESC
          first: 1
        ) {
          totalCount
        }
      }`,
      context
    )

    expect(context.crmContactsLoader as jest.Mock).toHaveBeenCalledWith(
      expect.objectContaining({ sort: "-created_at" })
    )
  })

  it("passes several categories to the loader", async () => {
    await runAuthenticatedQuery(
      `{
        crmContactsConnection(
          partnerID: "partner-1"
          categories: ["artist", "critic"]
          first: 1
        ) {
          totalCount
        }
      }`,
      context
    )

    expect(context.crmContactsLoader as jest.Mock).toHaveBeenCalledWith(
      expect.objectContaining({ categories: ["artist", "critic"] })
    )
  })

  it("passes the assignee filters to the loader", async () => {
    const assigneeQuery = (args: string) => `
      {
        crmContactsConnection(partnerID: "partner-1" ${args} first: 1) {
          totalCount
        }
      }
    `

    await runAuthenticatedQuery(
      assigneeQuery('assignedToUserID: "user-1"'),
      context
    )
    expect(context.crmContactsLoader as jest.Mock).toHaveBeenLastCalledWith(
      expect.objectContaining({ assigned_to_user_id: "user-1" })
    )

    await runAuthenticatedQuery(assigneeQuery("isUnassigned: true"), context)
    expect(context.crmContactsLoader as jest.Mock).toHaveBeenLastCalledWith(
      expect.objectContaining({ unassigned: true })
    )
  })

  it("omits unset, null and false assignee filters from the loader params", async () => {
    // toHaveBeenCalledWith ignores undefined keys, so check the keys directly
    const loaderKeys = (callIndex: number) => {
      return Object.keys(
        (context.crmContactsLoader as jest.Mock).mock.calls[callIndex][0]
      )
    }

    await runAuthenticatedQuery(
      `{ crmContactsConnection(partnerID: "partner-1", first: 1) { totalCount } }`,
      context
    )
    await runAuthenticatedQuery(
      `{ crmContactsConnection(partnerID: "partner-1", first: 1, assignedToUserID: null, isUnassigned: false) { totalCount } }`,
      context
    )
    ;[0, 1].forEach((callIndex) => {
      expect(loaderKeys(callIndex)).not.toContain("assigned_to_user_id")
      expect(loaderKeys(callIndex)).not.toContain("unassigned")
    })
  })

  it("rejects combining assignedToUserID with isUnassigned", async () => {
    await expect(
      runAuthenticatedQuery(
        `{ crmContactsConnection(partnerID: "partner-1", first: 1, assignedToUserID: "user-1", isUnassigned: true) { totalCount } }`,
        context
      )
    ).rejects.toThrow("cannot be combined")
    expect(context.crmContactsLoader as jest.Mock).not.toHaveBeenCalled()
  })

  it("returns a connection of contacts", async () => {
    const result = await runAuthenticatedQuery(query, context)

    expect(result).toEqual({
      crmContactsConnection: {
        totalCount: 1,
        edges: [
          {
            node: {
              internalID: "contact-1",
              emails: [{ address: "ada@example.com" }],
            },
          },
        ],
      },
    })
  })

  it("does not call any other loader for emails and locations", async () => {
    const crmContactEmailsLoader = jest.fn()
    const crmContactLocationsLoader = jest.fn()

    await runAuthenticatedQuery(query, {
      ...context,
      crmContactEmailsLoader,
      crmContactLocationsLoader,
    })

    expect(crmContactEmailsLoader).not.toHaveBeenCalled()
    expect(crmContactLocationsLoader).not.toHaveBeenCalled()
  })
})
