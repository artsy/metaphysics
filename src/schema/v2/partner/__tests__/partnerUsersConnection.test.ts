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
  it("returns the partner's ArtOS users", async () => {
    const partnerPermissionGrantMembersLoader = jest.fn().mockResolvedValue({
      body: [{ id: "u1", name: "Ada" }],
      headers: { "x-total-count": "1" },
    })

    const { partner } = await runAuthenticatedQuery(query, {
      partnerLoader,
      partnerPermissionGrantMembersLoader,
    })

    expect(partnerPermissionGrantMembersLoader).toHaveBeenCalledWith(
      expect.objectContaining({ partner_id: "p1" })
    )
    expect(partner.usersConnection.edges).toEqual([
      { node: { internalID: "u1", name: "Ada" } },
    ])
  })

  it("returns null when Gravity answers 403", async () => {
    const partnerPermissionGrantMembersLoader = jest
      .fn()
      .mockRejectedValue({ statusCode: 403 })

    const { partner } = await runAuthenticatedQuery(query, {
      partnerLoader,
      partnerPermissionGrantMembersLoader,
    })

    expect(partner.usersConnection).toBeNull()
  })
})
