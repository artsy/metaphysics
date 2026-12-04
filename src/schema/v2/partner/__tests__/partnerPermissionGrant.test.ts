import { graphql } from "graphql"
import { schema } from "schema/v2"
import { runAuthenticatedQuery, runQuery } from "schema/v2/test/utils"

const presets = [
  {
    key: "viewer",
    display_name: "Viewer",
    description: "Can view everything.",
    permissions: ["catalog:read"],
  },
  {
    key: "editor",
    display_name: "Editor",
    description: "Can edit everything.",
    permissions: ["catalog:read", "catalog:write"],
  },
]

describe("Partner.permissionGrantsConnection", () => {
  const query = `
    {
      partner(id: "partner-1") {
        permissionGrantsConnection(first: 10) {
          totalCount
          edges {
            node {
              internalID
              user { internalID name email }
              grantedBy { name }
              preset { key displayName }
              effectivePermissions
            }
          }
        }
      }
    }
  `

  it("returns grants with their users and presets", async () => {
    const partnerPermissionPresetsLoader = jest.fn().mockResolvedValue(presets)
    const partnerPermissionGrantsLoader = jest.fn().mockResolvedValue({
      body: [
        {
          id: "grant-1",
          partner_id: "partner-1",
          preset_key: "editor",
          effective_permissions: ["catalog:read", "catalog:write"],
          user: { id: "user-1", name: "Ada", email: "ada@example.com" },
          granted_by: {
            id: "user-2",
            name: "Grace",
            email: "grace@example.com",
          },
        },
        {
          id: "grant-2",
          partner_id: "partner-1",
          preset_key: "viewer",
          effective_permissions: ["catalog:read"],
          user: { id: "user-3", name: "Alan", email: "alan@example.com" },
          granted_by: null,
        },
      ],
      headers: { "x-total-count": "2" },
    })

    const result = await runAuthenticatedQuery(query, {
      partnerLoader: jest
        .fn()
        .mockResolvedValue({ _id: "partner-1-id", id: "partner-1" }),
      partnerPermissionGrantsLoader,
      partnerPermissionPresetsLoader,
    })

    const connection = result.partner.permissionGrantsConnection
    expect(connection.totalCount).toEqual(2)
    expect(connection.edges[0].node).toEqual({
      internalID: "grant-1",
      user: { internalID: "user-1", name: "Ada", email: "ada@example.com" },
      grantedBy: { name: "Grace" },
      preset: { key: "editor", displayName: "Editor" },
      effectivePermissions: ["catalog:read", "catalog:write"],
    })
    expect(connection.edges[1].node.grantedBy).toBeNull()
    expect(partnerPermissionGrantsLoader).toHaveBeenCalledWith(
      expect.objectContaining({ partner_id: "partner-1-id", total_count: true })
    )
    expect(partnerPermissionPresetsLoader).toHaveBeenCalledTimes(1)
    expect(partnerPermissionPresetsLoader).toHaveBeenCalledWith({
      partner_id: "partner-1-id",
    })
  })

  it("still lists grants when presets fail to load", async () => {
    const result = await runAuthenticatedQuery(
      `{
        partner(id: "partner-1") {
          permissionGrantsConnection(first: 10) {
            edges { node { internalID preset { key } } }
          }
        }
      }`,
      {
        partnerLoader: jest
          .fn()
          .mockResolvedValue({ _id: "partner-1-id", id: "partner-1" }),
        partnerPermissionGrantsLoader: jest.fn().mockResolvedValue({
          body: [
            { id: "grant-1", partner_id: "partner-1-id", preset_key: "editor" },
          ],
          headers: { "x-total-count": "1" },
        }),
        partnerPermissionPresetsLoader: jest
          .fn()
          .mockRejectedValue(new Error("Forbidden")),
      }
    )

    expect(result.partner.permissionGrantsConnection.edges).toEqual([
      { node: { internalID: "grant-1", preset: null } },
    ])
  })
})

describe("partnerPermissionPresets", () => {
  it("returns the presets for a partner", async () => {
    const partnerPermissionPresetsLoader = jest.fn().mockResolvedValue(presets)

    const result = await runAuthenticatedQuery(
      `{ partnerPermissionPresets(partnerID: "partner-1") { key displayName permissions } }`,
      { partnerPermissionPresetsLoader }
    )

    expect(partnerPermissionPresetsLoader).toHaveBeenCalledWith({
      partner_id: "partner-1",
    })
    expect(result.partnerPermissionPresets[0]).toEqual({
      key: "viewer",
      displayName: "Viewer",
      permissions: ["catalog:read"],
    })
  })

  it("returns null with an error, without failing the query, when Gravity refuses", async () => {
    const result = await graphql({
      schema,
      source: `{ partnerPermissionPresets(partnerID: "partner-1") { key } me { internalID } }`,
      contextValue: {
        accessToken: "secret",
        userID: "user-42",
        meLoader: jest.fn(),
        partnerPermissionPresetsLoader: jest
          .fn()
          .mockRejectedValue(new Error("Forbidden")),
      },
    })

    expect(result.data).toEqual({
      partnerPermissionPresets: null,
      me: { internalID: "user-42" },
    })
    expect(result.errors?.[0].path).toEqual(["partnerPermissionPresets"])
  })
})

describe("Me ArtOS access", () => {
  it("keeps the permissions when Gravity sends a source this schema doesn't know", async () => {
    const result = await runAuthenticatedQuery(
      `{ me { artosPermissions(partnerID: "partner-1") { permissions source } } }`,
      {
        meLoader: jest.fn().mockResolvedValue({ id: "me" }),
        mePartnerPermissionsLoader: jest
          .fn()
          .mockResolvedValue({ permissions: ["catalog:read"], source: "sso" }),
      }
    )

    expect(result.me.artosPermissions).toEqual({
      permissions: ["catalog:read"],
      source: null,
    })
  })

  it("returns no permissions and no source for a user without access", async () => {
    const result = await runAuthenticatedQuery(
      `{ me { artosPermissions(partnerID: "partner-1") { permissions source } } }`,
      {
        meLoader: jest.fn().mockResolvedValue({ id: "me" }),
        mePartnerPermissionsLoader: jest
          .fn()
          .mockResolvedValue({ permissions: [], source: null }),
      }
    )

    expect(result.me.artosPermissions).toEqual({
      permissions: [],
      source: null,
    })
  })

  it("returns the current user's permissions for a partner", async () => {
    const mePartnerPermissionsLoader = jest
      .fn()
      .mockResolvedValue({ permissions: ["catalog:read"], source: "grant" })

    const result = await runAuthenticatedQuery(
      `{ me { artosPermissions(partnerID: "partner-1") { permissions source } } }`,
      {
        meLoader: jest.fn().mockResolvedValue({ id: "me" }),
        mePartnerPermissionsLoader,
      }
    )

    expect(mePartnerPermissionsLoader).toHaveBeenCalledWith({
      partner_id: "partner-1",
    })
    expect(result.me.artosPermissions).toEqual({
      permissions: ["catalog:read"],
      source: "GRANT",
    })
  })

  it("lists the partners the user holds grants for, in grant order", async () => {
    const partnersLoader = jest.fn().mockResolvedValue({
      body: [
        { _id: "partner-2", id: "partner-2", name: "Gallery Two" },
        { _id: "partner-1", id: "partner-1", name: "Gallery One" },
      ],
    })

    const result = await runAuthenticatedQuery(
      `{ me { artosPartners { internalID name } } }`,
      {
        meLoader: jest.fn().mockResolvedValue({ id: "me" }),
        mePartnerPermissionGrantsLoader: jest
          .fn()
          .mockResolvedValue([
            { partner_id: "partner-1" },
            { partner_id: "partner-2" },
          ]),
        partnersLoader,
      }
    )

    expect(partnersLoader).toHaveBeenCalledWith({
      id: ["partner-1", "partner-2"],
      size: 2,
    })
    expect(result.me.artosPartners).toEqual([
      { internalID: "partner-1", name: "Gallery One" },
      { internalID: "partner-2", name: "Gallery Two" },
    ])
  })

  it("looks partners up in pages Gravity allows", async () => {
    const ids = Array.from({ length: 101 }, (_, i) => `partner-${i}`)
    const partnersLoader = jest.fn(({ id }) =>
      Promise.resolve({
        body: id.map((_id) => ({ _id, id: _id })),
        headers: {},
      })
    )

    const result = await runAuthenticatedQuery(
      `{ me { artosPartners { internalID } } }`,
      {
        meLoader: jest.fn().mockResolvedValue({ id: "me" }),
        mePartnerPermissionGrantsLoader: jest
          .fn()
          .mockResolvedValue(ids.map((partner_id) => ({ partner_id }))),
        partnersLoader,
      }
    )

    expect(partnersLoader).toHaveBeenCalledTimes(2)
    expect(partnersLoader).toHaveBeenCalledWith({
      id: ids.slice(0, 100),
      size: 100,
    })
    expect(partnersLoader).toHaveBeenCalledWith({
      id: ["partner-100"],
      size: 1,
    })
    expect(result.me.artosPartners).toHaveLength(101)
  })

  it("lists no partners for a user without grants", async () => {
    const partnersLoader = jest.fn()

    const result = await runAuthenticatedQuery(
      `{ me { artosPartners { internalID } } }`,
      {
        meLoader: jest.fn().mockResolvedValue({ id: "me" }),
        mePartnerPermissionGrantsLoader: jest.fn().mockResolvedValue([]),
        partnersLoader,
      }
    )

    expect(result.me.artosPartners).toEqual([])
    expect(partnersLoader).not.toHaveBeenCalled()
  })

  it("returns null, with an error, and keeps the rest of me when Gravity fails", async () => {
    const result = await graphql({
      schema,
      source: `{ me { internalID artosPartners { internalID } } }`,
      contextValue: {
        accessToken: "secret",
        userID: "user-42",
        meLoader: jest.fn().mockResolvedValue({ id: "me", _id: "me" }),
        mePartnerPermissionGrantsLoader: jest
          .fn()
          .mockResolvedValue([{ partner_id: "partner-1" }]),
        partnersLoader: jest.fn().mockRejectedValue(new Error("timeout")),
      },
    })

    expect(result.data?.me).toEqual({
      internalID: "user-42",
      artosPartners: null,
    })
    expect(result.errors?.[0].path).toEqual(["me", "artosPartners"])
  })
})

describe("Partner.artosPermissionsEnabled", () => {
  const query = `{ partner(id: "partner-1") { artosPermissionsEnabled } }`
  const partnerLoader = jest
    .fn()
    .mockResolvedValue({ _id: "partner-1-id", id: "partner-1" })

  it.each([true, false])("returns %s from Gravity", async (enabled) => {
    const partnerArtOSEnablementLoader = jest
      .fn()
      .mockResolvedValue({ enabled })

    const result = await runAuthenticatedQuery(query, {
      partnerLoader,
      partnerArtOSEnablementLoader,
    })

    expect(result.partner.artosPermissionsEnabled).toBe(enabled)
    expect(partnerArtOSEnablementLoader).toHaveBeenCalledWith({
      partner_id: "partner-1-id",
    })
  })

  it("returns null with an error, keeping the partner, when Gravity refuses", async () => {
    const result = await graphql({
      schema,
      source: `{ partner(id: "partner-1") { internalID artosPermissionsEnabled } }`,
      contextValue: {
        accessToken: "secret",
        userID: "user-42",
        partnerLoader,
        partnerArtOSEnablementLoader: jest
          .fn()
          .mockRejectedValue(new Error("Forbidden")),
      },
    })

    expect(result.data).toEqual({
      partner: { internalID: "partner-1-id", artosPermissionsEnabled: null },
    })
    expect(result.errors?.[0].path).toEqual([
      "partner",
      "artosPermissionsEnabled",
    ])
  })

  it("is null in lists, without calling Gravity", async () => {
    const partnerArtOSEnablementLoader = jest.fn()

    const result = await runAuthenticatedQuery(
      `{ me { artosPartners { artosPermissionsEnabled } } }`,
      {
        meLoader: jest.fn().mockResolvedValue({}),
        mePartnerPermissionGrantsLoader: jest
          .fn()
          .mockResolvedValue([{ partner_id: "partner-1-id" }]),
        partnersLoader: jest.fn().mockResolvedValue({
          body: [{ _id: "partner-1-id", id: "partner-1" }],
        }),
        partnerArtOSEnablementLoader,
      }
    )

    expect(result.me.artosPartners).toEqual([{ artosPermissionsEnabled: null }])
    expect(partnerArtOSEnablementLoader).not.toHaveBeenCalled()
  })

  it("is null when signed out", async () => {
    const result = await runQuery(query, { partnerLoader })

    expect(result.partner.artosPermissionsEnabled).toBeNull()
  })
})
