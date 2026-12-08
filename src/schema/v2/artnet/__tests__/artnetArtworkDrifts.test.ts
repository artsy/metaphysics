import { runAuthenticatedQuery } from "schema/v2/test/utils"

describe("Partner.artnetArtworkDriftsConnection", () => {
  const query = `
    {
      partner(id: "partner-1") {
        artnetArtworkDriftsConnection(first: 2) {
          totalCount
          edges {
            node {
              artnetArtworkID
              artnetID
              artwork {
                internalID
              }
              issues {
                fields
                actionType
                pushTaskID
                messages
                gaveUp
                unconfirmed
              }
            }
          }
        }
      }
    }
  `

  const drift = (overrides = {}) => ({
    artnet_artwork_id: "mirror-1",
    artnet_id: "artnet-1",
    artwork_id: "artwork-1",
    issues: [
      {
        fields: ["mediums", "price"],
        action_type: "Edit",
        push_task_id: "task-1",
        messages: ["Artnet could not take that medium"],
        gave_up: false,
        unconfirmed: false,
        occurred_at: "2026-12-01T00:00:00Z",
      },
    ],
    ...overrides,
  })

  const context = (loader) => ({
    partnerLoader: () => Promise.resolve({ id: "partner-1" }),
    artnetArtworkDriftsLoader: loader,
    artworkLoader: () => Promise.resolve({ _id: "artwork-1" }),
  })

  it("pages through the partner's artworks whose pushes did not land", async () => {
    const artnetArtworkDriftsLoader = jest.fn().mockResolvedValue({
      body: [drift()],
      headers: { "x-total-count": "3" },
    })

    const data = await runAuthenticatedQuery(
      query,
      context(artnetArtworkDriftsLoader)
    )

    expect(artnetArtworkDriftsLoader).toHaveBeenCalledWith({
      partner_id: "partner-1",
      page: 1,
      size: 2,
      total_count: true,
    })
    expect(data.partner.artnetArtworkDriftsConnection).toEqual({
      totalCount: 3,
      edges: [
        {
          node: {
            artnetArtworkID: "mirror-1",
            artnetID: "artnet-1",
            artwork: { internalID: "artwork-1" },
            issues: [
              {
                fields: ["mediums", "price"],
                actionType: "Edit",
                pushTaskID: "task-1",
                messages: ["Artnet could not take that medium"],
                gaveUp: false,
                unconfirmed: false,
              },
            ],
          },
        },
      ],
    })
  })

  // A Create that never came back links no artnet id, and the artwork may since have been deleted.
  it("tolerates a record Artnet never linked and an artwork that is gone", async () => {
    const artnetArtworkDriftsLoader = jest.fn().mockResolvedValue({
      body: [drift({ artnet_id: null })],
      headers: { "x-total-count": "1" },
    })

    const data = await runAuthenticatedQuery(query, {
      ...context(artnetArtworkDriftsLoader),
      artworkLoader: () => Promise.reject({ statusCode: 404 }),
    })

    const node = data.partner.artnetArtworkDriftsConnection.edges[0].node
    expect(node.artnetID).toBeNull()
    expect(node.artwork).toBeNull()
  })

  it("reports a push Gravity gave up on and one Artnet never answered", async () => {
    const artnetArtworkDriftsLoader = jest.fn().mockResolvedValue({
      body: [
        drift({
          issues: [
            {
              fields: ["title"],
              action_type: "Edit",
              push_task_id: "task-2",
              messages: ["Artnet has no record of this task"],
              gave_up: true,
              unconfirmed: true,
              occurred_at: "2026-12-01T00:00:00Z",
            },
          ],
        }),
      ],
      headers: { "x-total-count": "1" },
    })

    const data = await runAuthenticatedQuery(
      query,
      context(artnetArtworkDriftsLoader)
    )

    expect(
      data.partner.artnetArtworkDriftsConnection.edges[0].node.issues[0]
    ).toEqual({
      fields: ["title"],
      actionType: "Edit",
      pushTaskID: "task-2",
      messages: ["Artnet has no record of this task"],
      gaveUp: true,
      unconfirmed: true,
    })
  })
})
