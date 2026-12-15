import gql from "lib/gql"
import { runAuthenticatedQuery } from "schema/v2/test/utils"

describe("CreatePartnerListPublicationMutation", () => {
  const mutation = gql`
    mutation {
      createPartnerListPublication(
        input: {
          partnerListID: "list-abc"
          heading: "For Ben"
          artworkFieldVisibility: { price: false }
        }
      ) {
        partnerListPublicationOrError {
          __typename
          ... on CreatePartnerListPublicationSuccess {
            partnerListPublication {
              internalID
              heading
              slug
            }
          }
          ... on CreatePartnerListPublicationFailure {
            mutationError {
              message
            }
          }
        }
      }
    }
  `

  it("adds a room to the list and sends the room's settings to Gravity", async () => {
    const context = {
      createPartnerListPublicationLoader: jest.fn().mockResolvedValue({
        id: "pub-2",
        partner_list_id: "list-abc",
        heading: "For Ben",
        slug: "gallery-frieze-2",
      }),
    }

    const result = await runAuthenticatedQuery(mutation, context)

    expect(context.createPartnerListPublicationLoader).toHaveBeenCalledWith(
      "list-abc",
      {
        heading: "For Ben",
        artwork_field_visibility: { price: false },
      }
    )
    expect(result).toEqual({
      createPartnerListPublication: {
        partnerListPublicationOrError: {
          __typename: "CreatePartnerListPublicationSuccess",
          partnerListPublication: {
            internalID: "pub-2",
            heading: "For Ben",
            slug: "gallery-frieze-2",
          },
        },
      },
    })
  })

  it("leaves out elementAlignments and artworkFieldVisibility when they are null", async () => {
    const context = {
      createPartnerListPublicationLoader: jest.fn().mockResolvedValue({
        id: "pub-2",
        partner_list_id: "list-abc",
        heading: "For Ben",
        slug: "gallery-frieze-2",
      }),
    }
    const nullsMutation = gql`
      mutation {
        createPartnerListPublication(
          input: {
            partnerListID: "list-abc"
            heading: "For Ben"
            elementAlignments: null
            artworkFieldVisibility: null
          }
        ) {
          partnerListPublicationOrError {
            __typename
          }
        }
      }
    `

    const result = await runAuthenticatedQuery(nullsMutation, context)

    expect(
      context.createPartnerListPublicationLoader
    ).toHaveBeenCalledWith("list-abc", { heading: "For Ben" })
    expect(
      result.createPartnerListPublication.partnerListPublicationOrError
        .__typename
    ).toBe("CreatePartnerListPublicationSuccess")
  })

  it("returns a mutation error on failure", async () => {
    const context = {
      createPartnerListPublicationLoader: jest
        .fn()
        .mockRejectedValue({ body: { error: "Forbidden" } }),
    }

    const result = await runAuthenticatedQuery(mutation, context)

    expect(
      result.createPartnerListPublication.partnerListPublicationOrError
        .__typename
    ).toBe("CreatePartnerListPublicationFailure")
  })

  it("requires a signed in user", async () => {
    await expect(
      runAuthenticatedQuery(mutation, {
        createPartnerListPublicationLoader: undefined,
      })
    ).rejects.toThrow("You need to be signed in to perform this action")
  })
})
