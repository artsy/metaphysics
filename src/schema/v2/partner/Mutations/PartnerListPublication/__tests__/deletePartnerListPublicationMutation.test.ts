import gql from "lib/gql"
import { runAuthenticatedQuery } from "schema/v2/test/utils"

describe("DeletePartnerListPublicationMutation", () => {
  const mutation = gql`
    mutation {
      deletePartnerListPublication(
        input: { partnerListID: "list-abc", publicationID: "pub-2" }
      ) {
        partnerListPublicationOrError {
          __typename
          ... on DeletePartnerListPublicationSuccess {
            partnerListPublication {
              internalID
              slug
            }
          }
          ... on DeletePartnerListPublicationFailure {
            mutationError {
              message
            }
          }
        }
      }
    }
  `

  it("deletes the given room and returns it", async () => {
    const context = {
      deletePartnerListPublicationLoader: jest
        .fn()
        .mockResolvedValue({ id: "pub-2", slug: "gallery-frieze-2" }),
    }

    const result = await runAuthenticatedQuery(mutation, context)

    expect(context.deletePartnerListPublicationLoader).toHaveBeenCalledWith({
      partnerListID: "list-abc",
      publicationID: "pub-2",
    })
    expect(result).toEqual({
      deletePartnerListPublication: {
        partnerListPublicationOrError: {
          __typename: "DeletePartnerListPublicationSuccess",
          partnerListPublication: {
            internalID: "pub-2",
            slug: "gallery-frieze-2",
          },
        },
      },
    })
  })

  it("returns a mutation error on failure", async () => {
    const context = {
      deletePartnerListPublicationLoader: jest
        .fn()
        .mockRejectedValue({ body: { error: "Publication Not Found" } }),
    }

    const result = await runAuthenticatedQuery(mutation, context)

    expect(result).toEqual({
      deletePartnerListPublication: {
        partnerListPublicationOrError: {
          __typename: "DeletePartnerListPublicationFailure",
          mutationError: { message: "Publication Not Found" },
        },
      },
    })
  })

  it("throws when not authenticated", async () => {
    await expect(
      runAuthenticatedQuery(mutation, {
        deletePartnerListPublicationLoader: undefined,
      })
    ).rejects.toThrow("You need to be signed in to perform this action")
  })
})
