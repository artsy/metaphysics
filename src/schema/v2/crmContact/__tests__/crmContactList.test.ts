import { runAuthenticatedQuery, runQuery } from "schema/v2/test/utils"
import { HTTPError } from "lib/HTTPError"

const gravityList = {
  id: "list-1",
  partner_id: "partner-1",
  name: "VIP",
  description: "Top buyers",
  contacts_count: 3,
  created_by_id: "user-1",
  created_at: "2026-11-24T10:00:00Z",
  updated_at: "2026-11-24T11:00:00Z",
}

describe("crmContactList", () => {
  it("returns the list", async () => {
    const crmContactListLoader = jest.fn().mockResolvedValue(gravityList)

    const {
      crmContactList,
    } = await runAuthenticatedQuery(
      `{ crmContactList(id: "list-1") { internalID name description contactsCount partnerID } }`,
      { crmContactListLoader }
    )

    expect(crmContactListLoader).toHaveBeenCalledWith("list-1")
    expect(crmContactList).toEqual({
      internalID: "list-1",
      name: "VIP",
      description: "Top buyers",
      contactsCount: 3,
      partnerID: "partner-1",
    })
  })
})

describe("crmContactList when missing", () => {
  it("returns null for a 404", async () => {
    const crmContactListLoader = jest
      .fn()
      .mockRejectedValue(new HTTPError("Not Found", 404))

    const {
      crmContactList,
    } = await runAuthenticatedQuery(
      `{ crmContactList(id: "gone") { internalID } }`,
      { crmContactListLoader }
    )

    expect(crmContactList).toBeNull()
  })
})

describe("crmContactListsConnection", () => {
  it("passes the partner and sort to Gravity and paginates", async () => {
    const crmContactListsLoader = jest.fn().mockResolvedValue({
      body: [gravityList],
      headers: { "x-total-count": "1" },
    })

    const { crmContactListsConnection } = await runAuthenticatedQuery(
      `{
        crmContactListsConnection(partnerID: "partner-1", first: 4, sort: UPDATED_AT_DESC) {
          totalCount
          edges { node { internalID name } }
        }
      }`,
      { crmContactListsLoader }
    )

    expect(crmContactListsLoader).toHaveBeenCalledWith({
      partner_id: "partner-1",
      sort: "-updated_at",
      total_count: true,
      size: 4,
      offset: 0,
    })
    expect(crmContactListsConnection.totalCount).toEqual(1)
    expect(crmContactListsConnection.edges[0].node).toEqual({
      internalID: "list-1",
      name: "VIP",
    })
  })
})

describe("crmContactsConnection list filters and CRMContact.lists", () => {
  it("passes list params and returns embedded lists", async () => {
    const crmContactsLoader = jest.fn().mockResolvedValue({
      body: [
        {
          id: "contact-1",
          partner_id: "partner-1",
          lists: [{ id: "list-1", name: "VIP", color: "green" }],
        },
      ],
      headers: { "x-total-count": "1" },
    })

    const { crmContactsConnection } = await runAuthenticatedQuery(
      `{
        crmContactsConnection(partnerID: "partner-1", first: 10, listID: "list-1", listIDs: ["list-2"], excludeListIDs: ["list-3"]) {
          edges { node { lists { internalID name color } } }
        }
      }`,
      { crmContactsLoader }
    )

    expect(crmContactsLoader).toHaveBeenCalledWith(
      expect.objectContaining({
        list_id: "list-1",
        list_ids: ["list-2"],
        exclude_list_ids: ["list-3"],
      })
    )
    expect(crmContactsConnection.edges[0].node.lists).toEqual([
      { internalID: "list-1", name: "VIP", color: "GREEN" },
    ])
  })

  it("leaves out empty list params", async () => {
    const crmContactsLoader = jest
      .fn()
      .mockResolvedValue({ body: [], headers: { "x-total-count": "0" } })

    await runAuthenticatedQuery(
      `{ crmContactsConnection(partnerID: "partner-1", first: 10, listIDs: []) { totalCount } }`,
      { crmContactsLoader }
    )

    const params = crmContactsLoader.mock.calls[0][0]
    expect(params).not.toHaveProperty("list_ids")
    expect(params).not.toHaveProperty("list_id")
  })
})

describe("CRM contact list mutations", () => {
  const listFields = `
    crmContactListOrError {
      __typename
      ... on CreateCRMContactListSuccess { crmContactList { internalID } }
      ... on CreateCRMContactListFailure { mutationError { message statusCode } }
    }
  `

  it("creates a list", async () => {
    const createCrmContactListLoader = jest.fn().mockResolvedValue(gravityList)

    const { createCRMContactList } = await runAuthenticatedQuery(
      `mutation {
        createCRMContactList(input: { partnerID: "partner-1", name: "VIP", description: "Top" }) {
          ${listFields}
        }
      }`,
      { createCrmContactListLoader }
    )

    expect(createCrmContactListLoader).toHaveBeenCalledWith({
      partner_id: "partner-1",
      name: "VIP",
      description: "Top",
    })
    expect(createCRMContactList.crmContactListOrError).toEqual({
      __typename: "CreateCRMContactListSuccess",
      crmContactList: { internalID: "list-1" },
    })
  })

  it("creates a list with a color", async () => {
    const createCrmContactListLoader = jest.fn().mockResolvedValue(gravityList)

    await runAuthenticatedQuery(
      `mutation {
        createCRMContactList(input: { partnerID: "partner-1", name: "VIP", color: AMBER }) {
          ${listFields}
        }
      }`,
      { createCrmContactListLoader }
    )

    expect(createCrmContactListLoader).toHaveBeenCalledWith(
      expect.objectContaining({ color: "amber" })
    )
  })

  it("changes and clears a list's color", async () => {
    const updateCrmContactListLoader = jest.fn().mockResolvedValue(gravityList)

    await runAuthenticatedQuery(
      `mutation {
        updateCRMContactList(input: { id: "list-1", color: RED }) { clientMutationId }
      }`,
      { updateCrmContactListLoader }
    )
    expect(updateCrmContactListLoader).toHaveBeenLastCalledWith(
      "list-1",
      expect.objectContaining({ color: "red" })
    )

    await runAuthenticatedQuery(
      `mutation {
        updateCRMContactList(input: { id: "list-1", color: null }) { clientMutationId }
      }`,
      { updateCrmContactListLoader }
    )
    expect(updateCrmContactListLoader.mock.calls[1][1].color).toBeNull()
  })

  it("leaves color out of the update when it is omitted", async () => {
    const updateCrmContactListLoader = jest.fn().mockResolvedValue(gravityList)

    await runAuthenticatedQuery(
      `mutation {
        updateCRMContactList(input: { id: "list-1", name: "Top" }) { clientMutationId }
      }`,
      { updateCrmContactListLoader }
    )

    expect(updateCrmContactListLoader.mock.calls[0][1].color).toBeUndefined()
  })

  it("returns a failure for a duplicate name", async () => {
    const createCrmContactListLoader = jest.fn().mockRejectedValue(
      new HTTPError("Gravity error", 400, {
        type: "param_error",
        message: "Name has already been taken",
      } as any)
    )

    const { createCRMContactList } = await runAuthenticatedQuery(
      `mutation {
        createCRMContactList(input: { partnerID: "partner-1", name: "VIP" }) {
          ${listFields}
        }
      }`,
      { createCrmContactListLoader }
    )

    expect(createCRMContactList.crmContactListOrError.__typename).toEqual(
      "CreateCRMContactListFailure"
    )
    expect(
      createCRMContactList.crmContactListOrError.mutationError.statusCode
    ).toEqual(400)
  })

  it("updates, deletes, adds and removes a contact", async () => {
    const context = {
      updateCrmContactListLoader: jest.fn().mockResolvedValue(gravityList),
      deleteCrmContactListLoader: jest.fn().mockResolvedValue(gravityList),
      addCrmContactToListLoader: jest.fn().mockResolvedValue(gravityList),
      removeCrmContactFromListLoader: jest.fn().mockResolvedValue(gravityList),
    }

    await runAuthenticatedQuery(
      `mutation {
        updateCRMContactList(input: { id: "list-1", name: "Top" }) { clientMutationId }
        deleteCRMContactList(input: { id: "list-1" }) { clientMutationId }
        addCRMContactToList(input: { id: "list-1", contactID: "c-1" }) { clientMutationId }
        removeCRMContactFromList(input: { id: "list-1", contactID: "c-2" }) { clientMutationId }
      }`,
      context
    )

    expect(context.updateCrmContactListLoader).toHaveBeenCalledWith("list-1", {
      name: "Top",
      description: undefined,
    })
    expect(context.deleteCrmContactListLoader).toHaveBeenCalledWith("list-1")
    expect(context.addCrmContactToListLoader).toHaveBeenCalledWith({
      listId: "list-1",
      contactId: "c-1",
    })
    expect(context.removeCrmContactFromListLoader).toHaveBeenCalledWith({
      listId: "list-1",
      contactId: "c-2",
    })
  })

  it.each([
    [
      "updateCRMContactList",
      "updateCrmContactListLoader",
      `id: "list-1", name: "VIP"`,
    ],
    ["deleteCRMContactList", "deleteCrmContactListLoader", `id: "list-1"`],
    [
      "addCRMContactToList",
      "addCrmContactToListLoader",
      `id: "list-1", contactID: "c-1"`,
    ],
    [
      "removeCRMContactFromList",
      "removeCrmContactFromListLoader",
      `id: "list-1", contactID: "c-1"`,
    ],
  ])(
    "%s returns a failure when Gravity rejects it",
    async (field, loader, input) => {
      const typeName = field.charAt(0).toUpperCase() + field.slice(1)
      const context = {
        [loader]: jest
          .fn()
          .mockRejectedValue(
            new HTTPError("Gravity error", 404, { error: "Not Found" } as any)
          ),
      }

      const result = await runAuthenticatedQuery(
        `mutation {
        ${field}(input: { ${input} }) {
          crmContactListOrError {
            __typename
            ... on ${typeName}Failure { mutationError { statusCode } }
          }
        }
      }`,
        context
      )

      expect(result[field].crmContactListOrError).toEqual({
        __typename: `${typeName}Failure`,
        mutationError: { statusCode: 404 },
      })
    }
  )

  describe("batch add and remove", () => {
    const gravityJob = { job_id: "job-1", total: 2 }

    it.each([
      ["addCRMContactsToList", "addCrmContactsToListLoader"],
      ["removeCRMContactsFromList", "removeCrmContactsFromListLoader"],
    ])("%s queues a job", async (field, loader) => {
      const typeName = field.charAt(0).toUpperCase() + field.slice(1)
      const context = { [loader]: jest.fn().mockResolvedValue(gravityJob) }

      const result = await runAuthenticatedQuery(
        `mutation {
          ${field}(input: { id: "list-1", contactIDs: ["c-1", "c-2"] }) {
            batchJobOrError {
              __typename
              ... on ${typeName}Success { batchJob { jobID totalCount } }
            }
          }
        }`,
        context
      )

      expect(context[loader]).toHaveBeenCalledWith("list-1", {
        ids: ["c-1", "c-2"],
      })
      expect(result[field].batchJobOrError).toEqual({
        __typename: `${typeName}Success`,
        batchJob: { jobID: "job-1", totalCount: 2 },
      })
    })

    it.each([
      ["addCRMContactsToList", "addCrmContactsToListLoader"],
      ["removeCRMContactsFromList", "removeCrmContactsFromListLoader"],
    ])("%s rejects more than 1000 contacts", async (field, loader) => {
      const context = { [loader]: jest.fn() }
      const ids = Array.from({ length: 1001 }, (_, i) => `"c-${i}"`).join(",")

      await expect(
        runAuthenticatedQuery(
          `mutation {
            ${field}(input: { id: "list-1", contactIDs: [${ids}] }) {
              batchJobOrError { __typename }
            }
          }`,
          context
        )
      ).rejects.toThrow("cannot have more than 1000")
      expect(context[loader]).not.toHaveBeenCalled()
    })

    it.each([["addCRMContactsToList"], ["removeCRMContactsFromList"]])(
      "%s requires a signed in user",
      async (field) => {
        await expect(
          runQuery(
            `mutation {
              ${field}(input: { id: "list-1", contactIDs: ["c-1"] }) {
                batchJobOrError { __typename }
              }
            }`,
            {}
          )
        ).rejects.toThrow("signed in")
      }
    )

    it.each([
      ["addCRMContactsToList", "addCrmContactsToListLoader"],
      ["removeCRMContactsFromList", "removeCrmContactsFromListLoader"],
    ])(
      "%s returns a failure when Gravity rejects it",
      async (field, loader) => {
        const typeName = field.charAt(0).toUpperCase() + field.slice(1)
        const context = {
          [loader]: jest.fn().mockRejectedValue(
            new HTTPError("Gravity error", 400, {
              type: "param_error",
            } as any)
          ),
        }

        const result = await runAuthenticatedQuery(
          `mutation {
          ${field}(input: { id: "list-1", contactIDs: ["c-1"] }) {
            batchJobOrError {
              __typename
              ... on ${typeName}Failure { mutationError { statusCode } }
            }
          }
        }`,
          context
        )

        expect(result[field].batchJobOrError).toEqual({
          __typename: `${typeName}Failure`,
          mutationError: { statusCode: 400 },
        })
      }
    )
  })
})
