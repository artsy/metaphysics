import { runAuthenticatedQuery } from "schema/v2/test/utils"

const rule = {
  id: "rule-1",
  kind: "sender_contains",
  pattern: "noreply",
  created_by_id: "user-1",
  created_at: "2026-12-01T10:00:00+00:00",
}

describe("crmEmailIgnoreRulesConnection", () => {
  const query = `{
    crmEmailIgnoreRulesConnection(first: 5) {
      totalCount
      edges {
        node { internalID kind pattern createdByID }
      }
    }
  }`

  it("returns the rules", async () => {
    const crmEmailIgnoreRulesLoader = jest.fn().mockResolvedValue({
      body: [rule],
      headers: { "x-total-count": "1" },
    })

    const result = await runAuthenticatedQuery(query, {
      crmEmailIgnoreRulesLoader,
    })

    expect(crmEmailIgnoreRulesLoader).toHaveBeenCalledWith({
      total_count: true,
      size: 5,
      offset: 0,
    })
    expect(result.crmEmailIgnoreRulesConnection).toEqual({
      totalCount: 1,
      edges: [
        {
          node: {
            internalID: "rule-1",
            kind: "SENDER_CONTAINS",
            pattern: "noreply",
            createdByID: "user-1",
          },
        },
      ],
    })
  })
})
