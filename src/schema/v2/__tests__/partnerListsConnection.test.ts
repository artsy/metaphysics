import gql from "lib/gql"
import { runAuthenticatedQuery } from "schema/v2/test/utils"

describe("Partner.partnerListsConnection", () => {
  const partnerLists = [
    { id: "list-1", name: "A show", list_type: "show" },
    { id: "list-2", name: "A fair", list_type: "fair" },
  ]

  const buildContext = () => ({
    partnerLoader: jest.fn().mockResolvedValue({ id: "gallery-1" }),
    partnerListsLoader: jest.fn().mockResolvedValue({
      body: partnerLists,
      headers: { "x-total-count": "2" },
    }),
  })

  const query = (args: string) => gql`
    {
      partner(id: "gallery-1") {
        partnerListsConnection(${args}) {
          totalCount
          edges {
            node {
              internalID
              listType
            }
          }
        }
      }
    }
  `

  it("sends no list type filter when neither argument is given", async () => {
    const context = buildContext()

    const result = await runAuthenticatedQuery(query("first: 10"), context)

    expect(context.partnerListsLoader).toHaveBeenCalledWith({
      partner_id: "gallery-1",
      page: 1,
      size: 10,
      total_count: true,
    })
    expect(result.partner.partnerListsConnection.totalCount).toEqual(2)
  })

  it("forwards listType as list_type", async () => {
    const context = buildContext()

    await runAuthenticatedQuery(query("first: 10, listType: SHOW"), context)

    expect(context.partnerListsLoader).toHaveBeenCalledWith({
      partner_id: "gallery-1",
      page: 1,
      size: 10,
      total_count: true,
      list_type: "show",
    })
  })

  it("forwards listTypes as list_types", async () => {
    const context = buildContext()

    const result = await runAuthenticatedQuery(
      query("first: 10, listTypes: [SHOW, FAIR]"),
      context
    )

    expect(context.partnerListsLoader).toHaveBeenCalledWith({
      partner_id: "gallery-1",
      page: 1,
      size: 10,
      total_count: true,
      list_types: ["show", "fair"],
    })
    expect(
      result.partner.partnerListsConnection.edges.map((edge) => edge.node)
    ).toEqual([
      { internalID: "list-1", listType: "SHOW" },
      { internalID: "list-2", listType: "FAIR" },
    ])
  })

  it("prefers listTypes over listType when both are given", async () => {
    const context = buildContext()

    await runAuthenticatedQuery(
      query("first: 10, listType: OTHER, listTypes: [SHOW, FAIR]"),
      context
    )

    expect(context.partnerListsLoader).toHaveBeenCalledWith({
      partner_id: "gallery-1",
      page: 1,
      size: 10,
      total_count: true,
      list_types: ["show", "fair"],
    })
  })

  it("falls back to listType when listTypes is empty", async () => {
    const context = buildContext()

    await runAuthenticatedQuery(
      query("first: 10, listType: SHOW, listTypes: []"),
      context
    )

    expect(context.partnerListsLoader).toHaveBeenCalledWith({
      partner_id: "gallery-1",
      page: 1,
      size: 10,
      total_count: true,
      list_type: "show",
    })
  })
})
