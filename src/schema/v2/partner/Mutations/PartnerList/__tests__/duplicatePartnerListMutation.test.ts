import gql from "lib/gql"
import { runAuthenticatedQuery } from "schema/v2/test/utils"

describe("DuplicatePartnerListMutation", () => {
  const mutation = gql`
    mutation {
      duplicatePartnerList(
        input: {
          id: "list-123"
          listType: SHOW
          name: "Frieze 2027"
          startAt: "2027-03-01"
        }
      ) {
        partnerListOrError {
          __typename
          ... on DuplicatePartnerListSuccess {
            partnerList {
              internalID
              name
              listType
            }
          }
          ... on DuplicatePartnerListFailure {
            mutationError {
              message
            }
          }
        }
      }
    }
  `

  it("duplicates a partner list", async () => {
    const context = {
      duplicatePartnerListLoader: jest.fn().mockResolvedValue({
        id: "list-456",
        name: "Frieze 2027",
        list_type: "show",
        artworks_count: 0,
        created_at: "2026-12-18T00:00:00+00:00",
        updated_at: "2026-12-18T00:00:00+00:00",
      }),
    }

    const result = await runAuthenticatedQuery(mutation, context)

    expect(context.duplicatePartnerListLoader).toHaveBeenCalledWith(
      "list-123",
      { list_type: "show", name: "Frieze 2027", start_at: "2027-03-01" }
    )
    expect(result).toEqual({
      duplicatePartnerList: {
        partnerListOrError: {
          __typename: "DuplicatePartnerListSuccess",
          partnerList: {
            internalID: "list-456",
            name: "Frieze 2027",
            listType: "SHOW",
          },
        },
      },
    })
  })

  it("returns the error when Gravity rejects the request", async () => {
    const context = {
      duplicatePartnerListLoader: jest.fn().mockRejectedValue({
        statusCode: 404,
        body: { error: "Fair Not Found" },
      }),
    }

    const result = await runAuthenticatedQuery(mutation, context)

    expect(result.duplicatePartnerList.partnerListOrError).toEqual({
      __typename: "DuplicatePartnerListFailure",
      mutationError: { message: "Fair Not Found" },
    })
  })

  it("throws when not authenticated", async () => {
    await expect(
      runAuthenticatedQuery(mutation, { duplicatePartnerListLoader: undefined })
    ).rejects.toThrow("You need to be signed in to perform this action")
  })
})
