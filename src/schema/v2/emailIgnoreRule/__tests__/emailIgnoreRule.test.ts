import { runAuthenticatedQuery } from "schema/v2/test/utils"

const rule = {
  id: "rule-1",
  partner_id: null,
  kind: "sender_contains",
  pattern: "noreply",
  created_by_id: "user-1",
  created_at: "2026-12-01T10:00:00+00:00",
}

describe("emailIgnoreRulesConnection", () => {
  const query = `{
    emailIgnoreRulesConnection(first: 5) {
      totalCount
      edges {
        node { internalID partnerID kind pattern createdByID }
      }
    }
  }`

  it("returns the system rules", async () => {
    const emailIgnoreRulesLoader = jest.fn().mockResolvedValue({
      body: [rule],
      headers: { "x-total-count": "1" },
    })

    const result = await runAuthenticatedQuery(query, {
      emailIgnoreRulesLoader,
    })

    expect(emailIgnoreRulesLoader).toHaveBeenCalledWith({
      total_count: true,
      size: 5,
      offset: 0,
    })
    expect(result.emailIgnoreRulesConnection).toEqual({
      totalCount: 1,
      edges: [
        {
          node: {
            internalID: "rule-1",
            partnerID: null,
            kind: "SENDER_CONTAINS",
            pattern: "noreply",
            createdByID: "user-1",
          },
        },
      ],
    })
  })
})
