import gql from "lib/gql"
import { runAuthenticatedQuery } from "schema/v2/test/utils"

const query = gql`
  {
    partner(id: "partner-id") {
      usersConnection(first: 10) {
        totalCount
        edges {
          node {
            internalID
            name
            email
          }
        }
      }
    }
  }
`

const partnerLoader = jest
  .fn()
  .mockResolvedValue({ _id: "p1", id: "partner-id" })

describe("Partner.usersConnection", () => {
  it("returns the users from the partner's permission grants", async () => {
    const partnerPermissionGrantsLoader = jest.fn().mockResolvedValue({
      body: [
        { user: { id: "u1", name: "Ada", email: "ada@example.com" } },
        { user: null },
      ],
      headers: { "x-total-count": "2" },
    })

    const { partner } = await runAuthenticatedQuery(query, {
      partnerLoader,
      partnerPermissionGrantsLoader,
    })

    expect(partnerPermissionGrantsLoader).toHaveBeenCalledWith(
      expect.objectContaining({ partner_id: "p1" })
    )
    expect(partner.usersConnection.edges).toEqual([
      { node: { internalID: "u1", name: "Ada", email: "ada@example.com" } },
    ])
  })

  it("returns null when Gravity answers 403", async () => {
    const partnerPermissionGrantsLoader = jest
      .fn()
      .mockRejectedValue({ statusCode: 403 })

    const { partner } = await runAuthenticatedQuery(query, {
      partnerLoader,
      partnerPermissionGrantsLoader,
    })

    expect(partner.usersConnection).toBeNull()
  })
})
