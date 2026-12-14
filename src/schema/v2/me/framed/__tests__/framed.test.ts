import { runAuthenticatedQuery } from "schema/v2/test/utils"
import gql from "lib/gql"
import {
  formatFramedCount,
  parseFramedCount,
} from "schema/v2/me/framed/formatFramedCount"
import { FramedYearRow } from "schema/v2/me/framed/framedContent"

/** Vortex’s row for the user, with slugs standing in for Gravity IDs */
const ROW: FramedYearRow = {
  user_id: "user-id",
  year: 2026,
  first_name: "Maya",
  artworks_viewed: "1284",
  artists_viewed: "163",
  days_active: "94",
  busiest_month: "October",
  top_artist_id: "diambe",
  new_artist_ids: ["wifredo-lam", "kriss-munsya", "tracey-emin"],
  early_artwork_id: "wifredo-lam-animaux-fantastiques",
  latest_artwork_id: "tracey-emin-just-waiting-2022",
  centerpiece_artwork_id: "diambe-quando-eu-chegar-em-casa-ix",
  top_medium: "photography",
  medium_artwork_id: "kriss-munsya-dreams-tonite-1",
}

const framedYearsLoader = (row: FramedYearRow | null = ROW) =>
  jest.fn(async (_params?: Record<string, any>) => ({
    data: row ? [row] : [],
  }))

const query = gql`
  {
    me {
      framed(year: 2026) {
        year
        firstName
        stats {
          activeDays
          activeDaysCount
          artistsEngaged
          artworksViewed
          artworksViewedCount
          busiestMonth
        }
        topMedium
        hero {
          artist {
            name
          }
          artwork {
            title
          }
        }
        topArtist {
          name
        }
        newArtists {
          name
        }
        wall {
          centerpiece {
            title
          }
          commonThread {
            title
          }
          firstDiscovery {
            title
          }
          newestAddition {
            title
          }
        }
        recommendations {
          title
        }
        hasPersonalRecommendations
      }
    }
  }
`

const buildLoaders = (missing: string[] = []) => {
  const artistLoader = jest.fn((id: string) => {
    if (missing.includes(id)) {
      return Promise.reject(new Error("Artist Not Found"))
    }
    return Promise.resolve({ _id: id, id, name: `Artist ${id}` })
  })
  const artworkLoader = jest.fn((id: string) => {
    if (missing.includes(id)) {
      return Promise.reject(new Error("Artwork Not Found"))
    }
    return Promise.resolve({ _id: id, id, title: `Title ${id}` })
  })
  return { artistLoader, artworkLoader }
}

interface RunOptions {
  /** The user’s row in Vortex; null for a user outside the audience */
  row?: FramedYearRow | null
  missing?: string[]
  /** Artwork IDs Vortex recommends; none by default */
  personal?: string[]
  /** Works in the Most Loved collection */
  mostLoved?: Array<Record<string, unknown>>
}

const run = async ({
  row = ROW,
  missing = [],
  personal = [],
  mostLoved = [],
}: RunOptions = {}) => {
  const loaders = buildLoaders(missing)
  const vortexArtworkRecommendationsLoader = jest.fn(async () => ({
    data: personal.map((artwork_id) => ({ artwork_id })),
  }))
  const artworksLoader = jest.fn(async ({ ids }: { ids: string[] }) =>
    ids.map((id) => ({ _id: id, id, title: `Title ${id}` }))
  )
  const filterArtworksLoader = jest.fn(async () => ({ hits: mostLoved }))
  const vortexFramedYearsLoader = framedYearsLoader(row)

  const context: any = {
    meLoader: jest.fn().mockResolvedValue({}),
    ...loaders,
    artworksLoader,
    authenticatedLoaders: {
      vortexArtworkRecommendationsLoader,
      vortexFramedYearsLoader,
    },
    unauthenticatedLoaders: { filterArtworksLoader },
  }
  const { me } = await runAuthenticatedQuery(query, context)

  return {
    framed: me.framed,
    ...loaders,
    vortexArtworkRecommendationsLoader,
    vortexFramedYearsLoader,
    filterArtworksLoader,
    artworksLoader,
  }
}

const mostLovedWork = (id: string, extra: Record<string, unknown> = {}) => ({
  _id: id,
  id,
  title: `Title ${id}`,
  ...extra,
})

describe("me.framed", () => {
  it("serves the user’s row with artists and artworks from Gravity", async () => {
    const {
      framed,
      artistLoader,
      artworkLoader,
      vortexFramedYearsLoader,
    } = await run({
      personal: ["rec-1", "rec-2", "rec-3"],
    })

    expect(vortexFramedYearsLoader).toHaveBeenCalledWith(
      expect.objectContaining({ year: 2026 })
    )

    expect(artistLoader).toHaveBeenCalledWith("diambe")
    expect(artworkLoader).toHaveBeenCalledWith(
      "wifredo-lam-animaux-fantastiques"
    )

    expect(framed.year).toEqual(2026)
    expect(framed.firstName).toEqual("Maya")
    expect(framed.stats).toEqual({
      activeDays: "94",
      activeDaysCount: 94,
      artistsEngaged: "163",
      artworksViewed: "1,284",
      artworksViewedCount: 1284,
      busiestMonth: "October",
    })
    expect(framed.topMedium).toEqual("photography")
    expect(framed.topArtist).toEqual({ name: "Artist diambe" })
    expect(framed.newArtists).toEqual([
      { name: "Artist wifredo-lam" },
      { name: "Artist kriss-munsya" },
      { name: "Artist tracey-emin" },
    ])
    expect(framed.recommendations).toEqual([
      { title: "Title rec-1" },
      { title: "Title rec-2" },
      { title: "Title rec-3" },
    ])
    expect(framed.hasPersonalRecommendations).toBe(true)
  })

  it("builds the header from earliest save, most viewed and latest save", async () => {
    const { framed } = await run()

    expect(framed.hero).toEqual([
      {
        artist: null,
        artwork: { title: "Title wifredo-lam-animaux-fantastiques" },
      },
      {
        artist: null,
        artwork: { title: "Title diambe-quando-eu-chegar-em-casa-ix" },
      },
      {
        artist: null,
        artwork: { title: "Title tracey-emin-just-waiting-2022" },
      },
    ])
  })

  it("fills the header with the top artist when short on works", async () => {
    const { framed } = await run({
      missing: [
        "wifredo-lam-animaux-fantastiques",
        "diambe-quando-eu-chegar-em-casa-ix",
        "tracey-emin-just-waiting-2022",
      ],
    })

    expect(framed.hero).toEqual([
      {
        artist: null,
        artwork: { title: "Title kriss-munsya-dreams-tonite-1" },
      },
      { artist: { name: "Artist diambe" }, artwork: null },
      { artist: { name: "Artist wifredo-lam" }, artwork: null },
    ])
  })

  it("leaves blank wall slots null and drops missing artists", async () => {
    const { framed } = await run({
      missing: ["kriss-munsya", "tracey-emin-just-waiting-2022"],
    })

    expect(framed.wall.newestAddition).toBeNull()
    expect(framed.wall.firstDiscovery).toEqual({
      title: "Title wifredo-lam-animaux-fantastiques",
    })
    expect(framed.newArtists).toEqual([
      { name: "Artist wifredo-lam" },
      { name: "Artist tracey-emin" },
    ])
  })

  it("back-fills the rail from Most Loved when short on personal works", async () => {
    const { framed, filterArtworksLoader } = await run({
      personal: ["rec-1"],
      mostLoved: [
        mostLovedWork("rec-1"),
        mostLovedWork("loved-1"),
        mostLovedWork("loved-unlisted", { visibility_level: "unlisted" }),
        mostLovedWork("loved-2"),
      ],
    })

    expect(filterArtworksLoader).toHaveBeenCalledWith(
      expect.objectContaining({ marketing_collection_id: "most-loved" })
    )
    expect(framed.recommendations).toEqual([
      { title: "Title rec-1" },
      { title: "Title loved-1" },
      { title: "Title loved-2" },
    ])
    expect(framed.hasPersonalRecommendations).toBe(true)
  })

  it("fills the rail with up to six works, in Vortex's order", async () => {
    const { framed, vortexArtworkRecommendationsLoader } = await run({
      personal: ["rec-1", "rec-2", "rec-3", "rec-4", "rec-5", "rec-6", "rec-7"],
    })

    expect(framed.recommendations).toEqual([
      { title: "Title rec-1" },
      { title: "Title rec-2" },
      { title: "Title rec-3" },
      { title: "Title rec-4" },
      { title: "Title rec-5" },
      { title: "Title rec-6" },
    ])
    expect(vortexArtworkRecommendationsLoader).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 12 })
    )
  })

  it("back-fills up to six works from Most Loved", async () => {
    const { framed, filterArtworksLoader } = await run({
      personal: ["rec-1", "rec-2"],
      mostLoved: ["a", "b", "c", "d", "e"].map((id) =>
        mostLovedWork(`loved-${id}`)
      ),
    })

    expect(framed.recommendations).toHaveLength(6)
    expect(framed.recommendations[5]).toEqual({ title: "Title loved-d" })
    expect(filterArtworksLoader).toHaveBeenCalledWith(
      expect.objectContaining({ size: 12 })
    )
  })

  it("marks an all-Most-Loved rail as not personal", async () => {
    const { framed } = await run({
      mostLoved: [mostLovedWork("loved-1"), mostLovedWork("loved-2")],
    })

    expect(framed.recommendations).toHaveLength(2)
    expect(framed.hasPersonalRecommendations).toBe(false)
  })

  it("returns an empty rail when there are no works at all", async () => {
    const { framed } = await run()

    expect(framed.recommendations).toEqual([])
    expect(framed.hasPersonalRecommendations).toBe(false)
  })

  it("skips unlisted and unpublished works on the wall", async () => {
    const { framed } = await runAuthenticatedQuery(query, {
      meLoader: jest.fn().mockResolvedValue({}),
      artistLoader: jest.fn(async (id: string) => ({ _id: id, name: id })),
      artworkLoader: jest.fn(async (id: string) => ({
        _id: id,
        title: id,
        published: id !== "wifredo-lam-animaux-fantastiques",
        visibility_level:
          id === "tracey-emin-just-waiting-2022" ? "unlisted" : "listed",
      })),
      authenticatedLoaders: {
        vortexArtworkRecommendationsLoader: jest.fn(async () => ({ data: [] })),
        vortexFramedYearsLoader: framedYearsLoader(),
      },
      unauthenticatedLoaders: {
        filterArtworksLoader: jest.fn(async () => ({ hits: [] })),
      },
    }).then(({ me }) => me)

    expect(framed.wall.firstDiscovery).toBeNull()
    expect(framed.wall.newestAddition).toBeNull()
    expect(framed.wall.centerpiece).toEqual({
      title: "diambe-quando-eu-chegar-em-casa-ix",
    })
  })

  it("frames each work once in the header", async () => {
    const artworkLoader = jest.fn(async (id: string) => {
      // The earliest save is also the most viewed
      const sharedId =
        id === "diambe-quando-eu-chegar-em-casa-ix"
          ? "wifredo-lam-animaux-fantastiques"
          : id
      return { _id: sharedId, id: sharedId, title: `Title ${sharedId}` }
    })
    const context: any = {
      meLoader: jest.fn().mockResolvedValue({}),
      artistLoader: jest.fn(async (id: string) => ({ _id: id, name: id })),
      artworkLoader,
      authenticatedLoaders: {
        vortexArtworkRecommendationsLoader: jest.fn(async () => ({ data: [] })),
        vortexFramedYearsLoader: framedYearsLoader(),
      },
      unauthenticatedLoaders: {
        filterArtworksLoader: jest.fn(async () => ({ hits: [] })),
      },
    }

    const { me } = await runAuthenticatedQuery(query, context)

    expect(me.framed.hero).toEqual([
      {
        artist: null,
        artwork: { title: "Title wifredo-lam-animaux-fantastiques" },
      },
      {
        artist: null,
        artwork: { title: "Title tracey-emin-just-waiting-2022" },
      },
      {
        artist: null,
        artwork: { title: "Title kriss-munsya-dreams-tonite-1" },
      },
    ])
    // The wall itself may still repeat the work
    expect(me.framed.wall.centerpiece).toEqual(me.framed.wall.firstDiscovery)
  })

  it("keeps Vortex's ranking for the rail", async () => {
    const { artworksLoader } = await run({ personal: ["rec-2", "rec-1"] })

    expect(artworksLoader).toHaveBeenCalledWith({
      ids: ["rec-2", "rec-1"],
      batched: true,
    })
  })

  it("returns null for a user outside the year’s audience", async () => {
    const { framed } = await run({ row: null })

    expect(framed).toBeNull()
  })

  describe("impersonated requests", () => {
    const appTokenWithRoles = (roles: string) =>
      [
        "eyJhbGciOiJIUzI1NiJ9",
        Buffer.from(JSON.stringify({ roles })).toString("base64url"),
        "signature",
      ].join(".")

    const impersonate = async (appToken?: string) => {
      const vortexFramedYearsLoader = framedYearsLoader()
      const { me } = await runAuthenticatedQuery(
        gql`
          {
            me {
              framed(year: 2026) {
                firstName
              }
            }
          }
        `,
        {
          userID: "someone-else",
          xImpersonateUserID: "someone-else",
          appToken,
          unauthenticatedLoaders: { vortexFramedYearsLoader },
        }
      )

      return { framed: me.framed, vortexFramedYearsLoader }
    }

    it("reads the user’s row for an email provider", async () => {
      const { framed, vortexFramedYearsLoader } = await impersonate(
        appTokenWithRoles("email_provider")
      )

      expect(framed).toEqual({ firstName: "Maya" })
      expect(vortexFramedYearsLoader).toHaveBeenCalledWith({
        user_id: "someone-else",
        year: 2026,
      })
    })

    it("returns null without an email provider’s app token", async () => {
      const withoutToken = await impersonate()
      const otherApp = await impersonate(appTokenWithRoles("partner"))

      expect(withoutToken.framed).toBeNull()
      expect(otherApp.framed).toBeNull()
      expect(withoutToken.vortexFramedYearsLoader).not.toHaveBeenCalled()
      expect(otherApp.vortexFramedYearsLoader).not.toHaveBeenCalled()
    })
  })

  it("never shows the top artist as a new artist", async () => {
    const { framed } = await run({
      row: { ...ROW, new_artist_ids: ["diambe", "wifredo-lam"] },
    })

    expect(framed.newArtists).toEqual([{ name: "Artist wifredo-lam" }])
  })

  it("leaves blank export columns null", async () => {
    const { framed } = await run({
      row: {
        ...ROW,
        centerpiece_artwork_id: null,
        medium_artwork_id: null,
      },
    })

    expect(framed.wall.centerpiece).toBeNull()
    expect(framed.wall.commonThread).toBeNull()
    expect(framed.hero).toHaveLength(3)
  })
})

describe("formatFramedCount", () => {
  it("shows the export's bucket text as “<floor”", () => {
    expect(formatFramedCount({ count: "Under 10", floor: 10 })).toEqual("<10")
    expect(formatFramedCount({ count: "Less than 30", floor: 30 })).toEqual(
      "<30"
    )
  })

  it("shows small exact counts as “<floor”", () => {
    expect(formatFramedCount({ count: "9", floor: 10 })).toEqual("<10")
  })

  it("adds thousands separators, and reads ones already there", () => {
    expect(formatFramedCount({ count: "1284", floor: 10 })).toEqual("1,284")
    expect(formatFramedCount({ count: "1,284", floor: 10 })).toEqual("1,284")
  })

  it("shows unexpected text as given", () => {
    expect(formatFramedCount({ count: "n/a", floor: 10 })).toEqual("n/a")
  })
})

describe("parseFramedCount", () => {
  it("is null for a bucket, the number otherwise", () => {
    expect(parseFramedCount("Under 10")).toBeNull()
    expect(parseFramedCount("1,284")).toEqual(1284)
  })
})
