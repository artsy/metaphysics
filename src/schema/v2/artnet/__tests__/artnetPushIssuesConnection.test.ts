import { runAuthenticatedQuery } from "schema/v2/test/utils"

describe("Partner.artnetPushIssuesConnection", () => {
  const query = `
    {
      partner(id: "partner-1") {
        artnetPushIssuesConnection(first: 2) {
          totalCount
          edges {
            node {
              artnetArtworkID
              artnetID
              artwork {
                internalID
              }
              issues {
                internalID
                field
                code
                severity
                message
                actionType
                isRetryable
              }
            }
          }
        }
      }
    }
  `

  const entry = (overrides = {}) => ({
    artnet_artwork_id: "mirror-1",
    artnet_id: "artnet-1",
    artwork_id: "artwork-1",
    issues: [
      {
        id: "issue-1",
        action_type: "Edit",
        field: "mediums",
        code: "unknown_medium_skipped",
        severity: "warning",
        message: "Skipped unknown medium(s): Fresco",
        retryable: true,
        occurred_at: "2026-12-01T00:00:00Z",
      },
    ],
    ...overrides,
  })

  const context = (loader) => ({
    partnerLoader: () => Promise.resolve({ id: "partner-1" }),
    artnetPushIssuesLoader: loader,
    partnerArtworksAllLoader: jest
      .fn()
      .mockResolvedValue({ body: [{ _id: "artwork-1" }] }),
    artworkLoader: jest.fn(),
  })

  it("pages through the partner's artworks with open issues", async () => {
    const artnetPushIssuesLoader = jest.fn().mockResolvedValue({
      body: [entry()],
      headers: { "x-total-count": "3" },
    })

    const loaders = context(artnetPushIssuesLoader)
    const data = await runAuthenticatedQuery(query, loaders)

    expect(artnetPushIssuesLoader).toHaveBeenCalledWith({
      partner_id: "partner-1",
      page: 1,
      size: 2,
      total_count: true,
    })
    expect(data.partner.artnetPushIssuesConnection).toEqual({
      totalCount: 3,
      edges: [
        {
          node: {
            artnetArtworkID: "mirror-1",
            artnetID: "artnet-1",
            artwork: { internalID: "artwork-1" },
            issues: [
              {
                internalID: "issue-1",
                field: "MEDIUMS",
                code: "unknown_medium_skipped",
                severity: "WARNING",
                message: "Skipped unknown medium(s): Fresco",
                actionType: "Edit",
                isRetryable: true,
              },
            ],
          },
        },
      ],
    })
  })

  it("returns the creators a user can choose from on an unsure artist", async () => {
    const candidatesQuery = `
      {
        partner(id: "partner-1") {
          artnetPushIssuesConnection(first: 2) {
            edges {
              node {
                issues {
                  code
                  candidates {
                    artnetID
                    name
                    isCollaboration
                    birthYear
                    deathYear
                    nationalities
                    isExactMembership
                    members {
                      artnetID
                      name
                    }
                  }
                }
              }
            }
          }
        }
      }
    `
    const artnetPushIssuesLoader = jest.fn().mockResolvedValue({
      body: [
        entry({
          issues: [
            {
              id: "issue-1",
              action_type: "Create",
              field: "artist",
              code: "creator_unconfirmed",
              severity: "warning",
              message:
                "Artnet has no confident match for Andy Warhal; choose from its 2 candidates",
              retryable: false,
              occurred_at: "2026-12-01T00:00:00Z",
              candidates: [
                {
                  id: "426249633",
                  name: "Andy Warhol",
                  isCollaboration: false,
                  birthYear: 1928,
                  deathYear: 1987,
                  nationalities: ["American"],
                  members: [],
                },
                {
                  id: "423818471",
                  name: "Ilya and Emilia Kabakov",
                  isCollaboration: true,
                  members: [
                    { id: "1", name: "Ilya Kabakov" },
                    { id: "2", name: "Emilia Kabakov" },
                  ],
                  isExactMembership: true,
                },
              ],
            },
            {
              id: "issue-2",
              action_type: "Edit",
              field: "mediums",
              code: "unknown_medium_skipped",
              severity: "warning",
              message: "Skipped unknown medium(s): Fresco",
              retryable: true,
              occurred_at: "2026-12-01T00:00:00Z",
            },
          ],
        }),
      ],
      headers: { "x-total-count": "1" },
    })

    const data = await runAuthenticatedQuery(
      candidatesQuery,
      context(artnetPushIssuesLoader)
    )

    const [
      unsure,
      other,
    ] = data.partner.artnetPushIssuesConnection.edges[0].node.issues
    expect(unsure.code).toEqual("creator_unconfirmed")
    expect(unsure.candidates).toEqual([
      {
        artnetID: "426249633",
        name: "Andy Warhol",
        isCollaboration: false,
        birthYear: 1928,
        deathYear: 1987,
        nationalities: ["American"],
        isExactMembership: null,
        members: [],
      },
      {
        artnetID: "423818471",
        name: "Ilya and Emilia Kabakov",
        isCollaboration: true,
        birthYear: null,
        deathYear: null,
        nationalities: [],
        isExactMembership: true,
        members: [
          { artnetID: "1", name: "Ilya Kabakov" },
          { artnetID: "2", name: "Emilia Kabakov" },
        ],
      },
    ])
    expect(other.candidates).toBeNull()
  })

  it("tolerates a record Artnet never linked and an artwork that is gone", async () => {
    const artnetPushIssuesLoader = jest.fn().mockResolvedValue({
      body: [entry({ artnet_id: null })],
      headers: { "x-total-count": "1" },
    })

    const data = await runAuthenticatedQuery(query, {
      ...context(artnetPushIssuesLoader),
      partnerArtworksAllLoader: jest.fn().mockResolvedValue({ body: [] }),
    })

    const node = data.partner.artnetPushIssuesConnection.edges[0].node
    expect(node.artnetID).toBeNull()
    expect(node.artwork).toBeNull()
  })

  it("loads the page's artworks in one request, however many there are", async () => {
    const artnetPushIssuesLoader = jest.fn().mockResolvedValue({
      body: [
        entry(),
        entry({ artnet_artwork_id: "mirror-2", artwork_id: "artwork-2" }),
      ],
      headers: { "x-total-count": "2" },
    })
    const partnerArtworksAllLoader = jest.fn().mockResolvedValue({
      body: [{ _id: "artwork-2" }, { _id: "artwork-1" }],
    })
    const artworkLoader = jest.fn()

    const data = await runAuthenticatedQuery(query, {
      ...context(artnetPushIssuesLoader),
      partnerArtworksAllLoader,
      artworkLoader,
    })

    expect(partnerArtworksAllLoader).toHaveBeenCalledTimes(1)
    expect(partnerArtworksAllLoader).toHaveBeenCalledWith("partner-1", {
      artwork_id: ["artwork-1", "artwork-2"],
      include_non_artsy_listed: true,
      size: 2,
    })
    expect(artworkLoader).not.toHaveBeenCalled()
    expect(
      data.partner.artnetPushIssuesConnection.edges.map(
        ({ node }) => node.artwork.internalID
      )
    ).toEqual(["artwork-1", "artwork-2"])
  })

  it("still returns the issues when the artworks cannot be loaded", async () => {
    const artnetPushIssuesLoader = jest.fn().mockResolvedValue({
      body: [entry()],
      headers: { "x-total-count": "1" },
    })

    const data = await runAuthenticatedQuery(query, {
      ...context(artnetPushIssuesLoader),
      partnerArtworksAllLoader: jest
        .fn()
        .mockRejectedValue({ statusCode: 403 }),
    })

    expect(data.partner.artnetPushIssuesConnection.totalCount).toEqual(1)
    const node = data.partner.artnetPushIssuesConnection.edges[0].node
    expect(node.artwork).toBeNull()
    expect(node.issues.map((issue) => issue.internalID)).toEqual(["issue-1"])
  })

  it("asks for no artworks when the page is empty", async () => {
    const artnetPushIssuesLoader = jest
      .fn()
      .mockResolvedValue({ body: [], headers: { "x-total-count": "0" } })
    const partnerArtworksAllLoader = jest.fn()

    const data = await runAuthenticatedQuery(query, {
      ...context(artnetPushIssuesLoader),
      partnerArtworksAllLoader,
    })

    expect(partnerArtworksAllLoader).not.toHaveBeenCalled()
    expect(data.partner.artnetPushIssuesConnection.edges).toEqual([])
  })

  it("reports an issue about the whole record whose outcome is unknown", async () => {
    const artnetPushIssuesLoader = jest.fn().mockResolvedValue({
      body: [
        entry({
          issues: [
            {
              id: "issue-2",
              action_type: "Edit",
              field: null,
              code: "outcome_unknown",
              severity: "unknown",
              message: "Artnet has no record of this task",
              retryable: false,
              occurred_at: "2026-12-01T00:00:00Z",
            },
          ],
        }),
      ],
      headers: { "x-total-count": "1" },
    })

    const data = await runAuthenticatedQuery(
      query,
      context(artnetPushIssuesLoader)
    )

    expect(
      data.partner.artnetPushIssuesConnection.edges[0].node.issues[0]
    ).toEqual({
      internalID: "issue-2",
      field: null,
      code: "outcome_unknown",
      severity: "UNKNOWN",
      message: "Artnet has no record of this task",
      actionType: "Edit",
      isRetryable: false,
    })
  })
})
