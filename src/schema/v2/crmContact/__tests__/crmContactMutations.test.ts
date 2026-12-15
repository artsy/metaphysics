import { runAuthenticatedQuery } from "schema/v2/test/utils"
import { HTTPError } from "lib/HTTPError"
import { toQueryString } from "lib/helpers"
import { constructUrlAndParams } from "lib/apis/fetch"

const contact = {
  id: "contact-1",
  partner_id: "partner-1",
  contact_type: "person",
  display_name: "Ada Lovelace",
  status: "active",
}

const gravityError = (statusCode: number, body: Record<string, unknown>) =>
  new HTTPError("Gravity error", statusCode, body as any)

describe("createCRMContact", () => {
  const mutation = `
    mutation {
      createCRMContact(input: {
        partnerID: "partner-1"
        contactType: PERSON
        firstName: "Ada"
        categories: ["collector"]
        emails: [{ address: "ada@example.com", isPrimary: true }]
        locations: [{ countryCode: "GB", cityName: "London" }]
      }) {
        crmContactOrError {
          __typename
          ... on CreateCRMContactSuccess {
            crmContact { internalID displayName }
          }
          ... on CreateCRMContactFailure {
            mutationError { message statusCode }
          }
        }
      }
    }
  `

  it("passes snake_cased params to Gravity", async () => {
    const createCrmContactLoader = jest.fn().mockResolvedValue(contact)

    await runAuthenticatedQuery(mutation, { createCrmContactLoader })

    expect(createCrmContactLoader).toHaveBeenCalledWith({
      partner_id: "partner-1",
      contact_type: "person",
      first_name: "Ada",
      last_name: undefined,
      company: undefined,
      phone: undefined,
      categories: ["collector"],
      notes: undefined,
      budget_min: undefined,
      budget_max: undefined,
      budget_currency: undefined,
      consented_at: undefined,
      assigned_to_user_id: undefined,
      emails: [{ address: "ada@example.com", is_primary: true }],
      locations: [
        { country_code: "GB", city_name: "London", is_primary: undefined },
      ],
    })
  })

  it("passes custom fields and sends empty lists as null", async () => {
    const createCrmContactLoader = jest.fn().mockResolvedValue(contact)

    await runAuthenticatedQuery(
      `mutation {
        createCRMContact(input: {
          partnerID: "partner-1"
          contactType: PERSON
          firstName: "Ada"
          categories: []
          customFields: [{ name: "Interests", value: "Sculpture" }]
        }) {
          crmContactOrError { __typename }
        }
      }`,
      { createCrmContactLoader }
    )

    expect(createCrmContactLoader).toHaveBeenCalledWith(
      expect.objectContaining({
        categories: null,
        custom_fields: [{ name: "Interests", value: "Sculpture" }],
      })
    )
  })

  it("passes nested addresses to Gravity", async () => {
    const createCrmContactLoader = jest.fn().mockResolvedValue(contact)

    await runAuthenticatedQuery(
      `mutation {
        createCRMContact(input: {
          partnerID: "partner-1"
          contactType: PERSON
          firstName: "Ada"
          addresses: [{
            addressType: BILLING, addressLine1: "1 Main St", city: "London",
            postalCode: "N1 9GU", country: "GB"
          }]
        }) {
          crmContactOrError { __typename }
        }
      }`,
      { createCrmContactLoader }
    )

    expect(createCrmContactLoader).toHaveBeenCalledWith(
      expect.objectContaining({
        addresses: [
          {
            address_type: "billing",
            address_line_1: "1 Main St",
            address_line_2: undefined,
            city: "London",
            region: undefined,
            postal_code: "N1 9GU",
            country: "GB",
          },
        ],
      })
    )
  })

  it("returns the created contact", async () => {
    const result = await runAuthenticatedQuery(mutation, {
      createCrmContactLoader: jest.fn().mockResolvedValue(contact),
    })

    expect(result.createCRMContact.crmContactOrError).toEqual({
      __typename: "CreateCRMContactSuccess",
      crmContact: { internalID: "contact-1", displayName: "Ada Lovelace" },
    })
  })

  it("returns a failure when Gravity rejects the request", async () => {
    const result = await runAuthenticatedQuery(mutation, {
      createCrmContactLoader: jest.fn().mockRejectedValue(
        gravityError(400, {
          type: "param_error",
          message: "ada@example.com is already used by contact Ada Lovelace",
        })
      ),
    })

    expect(result.createCRMContact.crmContactOrError).toEqual({
      __typename: "CreateCRMContactFailure",
      mutationError: {
        message: "ada@example.com is already used by contact Ada Lovelace",
        statusCode: 400,
      },
    })
  })
})

describe("updateCRMContact", () => {
  const mutation = `
    mutation {
      updateCRMContact(input: { id: "contact-1", lastName: "King", notes: null }) {
        crmContactOrError {
          __typename
          ... on UpdateCRMContactSuccess { crmContact { internalID } }
        }
      }
    }
  `

  it("sends only what the client provided, including explicit nulls", async () => {
    const updateCrmContactLoader = jest.fn().mockResolvedValue(contact)

    const result = await runAuthenticatedQuery(mutation, {
      updateCrmContactLoader,
    })

    expect(updateCrmContactLoader).toHaveBeenCalledWith("contact-1", {
      contact_type: undefined,
      first_name: undefined,
      last_name: "King",
      company: undefined,
      phone: undefined,
      categories: undefined,
      notes: null,
      budget_min: undefined,
      budget_max: undefined,
      budget_currency: undefined,
      assigned_to_user_id: undefined,
    })
    expect(result.updateCRMContact.crmContactOrError.__typename).toEqual(
      "UpdateCRMContactSuccess"
    )
  })
})

describe("updateCRMContact with a budget", () => {
  const mutation = `
    mutation {
      updateCRMContact(input: { id: "contact-1", budgetMin: 1000, budgetMax: null, budgetCurrency: "USD" }) {
        crmContactOrError {
          __typename
          ... on UpdateCRMContactSuccess { crmContact { internalID budgetMin budgetMax budgetCurrency } }
        }
      }
    }
  `

  it("forwards the budget fields, including explicit nulls", async () => {
    const updateCrmContactLoader = jest.fn().mockResolvedValue({
      ...contact,
      budget_min: "1000.0",
      budget_max: null,
      budget_currency: "USD",
    })

    const result = await runAuthenticatedQuery(mutation, {
      updateCrmContactLoader,
    })

    expect(updateCrmContactLoader).toHaveBeenCalledWith(
      "contact-1",
      expect.objectContaining({
        budget_min: 1000,
        budget_max: null,
        budget_currency: "USD",
      })
    )
    expect(result.updateCRMContact.crmContactOrError.crmContact).toEqual({
      internalID: "contact-1",
      budgetMin: 1000,
      budgetMax: null,
      budgetCurrency: "USD",
    })
  })
})

describe("updateCRMContact with a consent date", () => {
  const mutation = (consentedAt: string) => `
    mutation {
      updateCRMContact(input: { id: "contact-1", consentedAt: ${consentedAt} }) {
        crmContactOrError {
          __typename
          ... on UpdateCRMContactSuccess { crmContact { internalID consentedAt } }
        }
      }
    }
  `

  it("forwards the consent date and returns it", async () => {
    const updateCrmContactLoader = jest.fn().mockResolvedValue({
      ...contact,
      consented_at: "2026-11-01T10:00:00+00:00",
    })

    const result = await runAuthenticatedQuery(
      mutation(`"2026-11-01T10:00:00Z"`),
      { updateCrmContactLoader }
    )

    expect(updateCrmContactLoader).toHaveBeenCalledWith(
      "contact-1",
      expect.objectContaining({ consented_at: "2026-11-01T10:00:00Z" })
    )
    expect(result.updateCRMContact.crmContactOrError.crmContact).toEqual({
      internalID: "contact-1",
      consentedAt: "2026-11-01T10:00:00+00:00",
    })
  })

  it("forwards an explicit null so that consent is cleared", async () => {
    const updateCrmContactLoader = jest
      .fn()
      .mockResolvedValue({ ...contact, consented_at: null })

    await runAuthenticatedQuery(mutation("null"), { updateCrmContactLoader })

    expect(updateCrmContactLoader).toHaveBeenCalledWith(
      "contact-1",
      expect.objectContaining({ consented_at: null })
    )
  })
})

describe("updateCRMContact with an empty categories list", () => {
  const mutation = `
    mutation {
      updateCRMContact(input: { id: "contact-1", categories: [] }) {
        crmContactOrError { __typename }
      }
    }
  `

  it("sends null so that categories are cleared", async () => {
    const updateCrmContactLoader = jest.fn().mockResolvedValue(contact)

    await runAuthenticatedQuery(mutation, { updateCrmContactLoader })

    expect(updateCrmContactLoader).toHaveBeenCalledWith(
      "contact-1",
      expect.objectContaining({ categories: null })
    )
  })

  it("reaches Gravity as a null in the request body", async () => {
    const updateCrmContactLoader = jest.fn().mockResolvedValue(contact)

    await runAuthenticatedQuery(mutation, { updateCrmContactLoader })

    // Loaders serialize params into a query string, then rebuild a JSON body
    // from it, so check the real round trip rather than the mocked loader.
    const [, params] = updateCrmContactLoader.mock.calls[0]
    const { body } = constructUrlAndParams(
      "PUT",
      `crm_contact/contact-1?${toQueryString(params)}`
    )

    expect(body).toHaveProperty("categories", null)
  })
})

describe("updateCRMContact with custom fields", () => {
  const mutation = (customFields: string) => `
    mutation {
      updateCRMContact(input: { id: "contact-1", customFields: ${customFields} }) {
        crmContactOrError {
          __typename
          ... on UpdateCRMContactSuccess { crmContact { customFields { name value } } }
        }
      }
    }
  `

  it("forwards the fields in order and returns them", async () => {
    const customFields = [
      { name: "Interests", value: "Sculpture" },
      { name: "Fair", value: "Frieze" },
    ]
    const updateCrmContactLoader = jest
      .fn()
      .mockResolvedValue({ ...contact, custom_fields: customFields })

    const result = await runAuthenticatedQuery(
      mutation(
        `[{ name: "Interests", value: "Sculpture" }, { name: "Fair", value: "Frieze" }]`
      ),
      { updateCrmContactLoader }
    )

    expect(updateCrmContactLoader).toHaveBeenCalledWith(
      "contact-1",
      expect.objectContaining({ custom_fields: customFields })
    )
    expect(
      result.updateCRMContact.crmContactOrError.crmContact.customFields
    ).toEqual(customFields)
  })

  it("survives the request round trip as a list of pairs", async () => {
    const updateCrmContactLoader = jest.fn().mockResolvedValue(contact)

    await runAuthenticatedQuery(
      mutation(`[{ name: "Interests", value: "Painting, Sculpture" }]`),
      { updateCrmContactLoader }
    )

    const [, params] = updateCrmContactLoader.mock.calls[0]
    const { body } = constructUrlAndParams(
      "PUT",
      `crm_contact/contact-1?${toQueryString(params)}`
    )

    expect(body).toHaveProperty("custom_fields", [
      { name: "Interests", value: "Painting, Sculpture" },
    ])
  })

  it("sends null for an empty list so that the fields are cleared", async () => {
    const updateCrmContactLoader = jest.fn().mockResolvedValue(contact)

    await runAuthenticatedQuery(mutation("[]"), { updateCrmContactLoader })

    const [, params] = updateCrmContactLoader.mock.calls[0]
    expect(params).toHaveProperty("custom_fields", null)
    const { body } = constructUrlAndParams(
      "PUT",
      `crm_contact/contact-1?${toQueryString(params)}`
    )
    expect(body).toHaveProperty("custom_fields", null)
  })
})

describe("archiveCRMContact and unarchiveCRMContact", () => {
  it("archives a contact", async () => {
    const archiveCrmContactLoader = jest
      .fn()
      .mockResolvedValue({ ...contact, status: "archived" })

    const result = await runAuthenticatedQuery(
      `mutation {
        archiveCRMContact(input: { id: "contact-1" }) {
          crmContactOrError {
            ... on ArchiveCRMContactSuccess { crmContact { status } }
          }
        }
      }`,
      { archiveCrmContactLoader }
    )

    expect(archiveCrmContactLoader).toHaveBeenCalledWith("contact-1")
    expect(result.archiveCRMContact.crmContactOrError).toEqual({
      crmContact: { status: "ARCHIVED" },
    })
  })

  it("unarchives a contact", async () => {
    const unarchiveCrmContactLoader = jest.fn().mockResolvedValue(contact)

    const result = await runAuthenticatedQuery(
      `mutation {
        unarchiveCRMContact(input: { id: "contact-1" }) {
          crmContactOrError {
            ... on UnarchiveCRMContactSuccess { crmContact { status } }
          }
        }
      }`,
      { unarchiveCrmContactLoader }
    )

    expect(unarchiveCrmContactLoader).toHaveBeenCalledWith("contact-1")
    expect(result.unarchiveCRMContact.crmContactOrError).toEqual({
      crmContact: { status: "ACTIVE" },
    })
  })
})
