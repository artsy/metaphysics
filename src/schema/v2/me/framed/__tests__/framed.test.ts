import { runAuthenticatedQuery } from "schema/v2/test/utils"
import gql from "lib/gql"
import { formatFramedCount } from "schema/v2/me/framed/formatFramedCount"

const query = gql`
  {
    me {
      framed(year: 2026) {
        year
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
          artist {
            name
          }
          featureArtwork {
            title
          }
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
      }
    }
  }
`

const buildLoaders = (missing: string[] = []) => {
  const artistLoader = jest.fn((slug: string) => {
    if (missing.includes(slug)) {
      return Promise.reject(new Error("Artist Not Found"))
    }
    return Promise.resolve({ _id: slug, id: slug, name: `Artist ${slug}` })
  })
  const artworkLoader = jest.fn((slug: string) => {
    if (missing.includes(slug)) {
      return Promise.reject(new Error("Artwork Not Found"))
    }
    return Promise.resolve({ _id: slug, id: slug, title: `Title ${slug}` })
  })
  return { artistLoader, artworkLoader }
}

describe("me.framed", () => {
  it("serves the sample content with artists and artworks from Gravity", async () => {
    const { artistLoader, artworkLoader } = buildLoaders()

    const { me } = await runAuthenticatedQuery(query, {
      meLoader: jest.fn().mockResolvedValue({}),
      artistLoader,
      artworkLoader,
    })

    expect(artistLoader).toHaveBeenCalledWith("diambe")
    expect(artworkLoader).toHaveBeenCalledWith("diambe-honeycomb-ii")

    expect(me.framed.year).toEqual(2026)
    expect(me.framed.stats).toEqual({
      activeDays: "94",
      activeDaysCount: 94,
      artistsEngaged: "163",
      artworksViewed: "1,284",
      artworksViewedCount: 1284,
      busiestMonth: "October",
    })
    expect(me.framed.topMedium).toEqual("photography")
    expect(me.framed.hero).toEqual([
      {
        artist: null,
        artwork: { title: "Title diambe-quando-eu-chegar-em-casa-ix" },
      },
      { artist: null, artwork: { title: "Title paolo-pibi-liminal-1" } },
      {
        artist: null,
        artwork: { title: "Title kriss-munsya-dreams-tonite-1" },
      },
    ])
    expect(me.framed.topArtist).toEqual({
      artist: { name: "Artist diambe" },
      featureArtwork: { title: "Title diambe-honeycomb-ii" },
    })
    expect(me.framed.newArtists).toEqual([
      { name: "Artist wifredo-lam" },
      { name: "Artist kriss-munsya" },
      { name: "Artist tracey-emin" },
    ])
    // The same work may fill more than one slot
    expect(me.framed.wall.centerpiece).toEqual(me.framed.hero[0].artwork)
    expect(me.framed.recommendations).toHaveLength(3)
  })

  it("drops artists and artworks Gravity can't return instead of failing", async () => {
    const { artistLoader, artworkLoader } = buildLoaders([
      "kriss-munsya",
      "paolo-pibi-liminal-1",
      "diambe-honeycomb-ii",
    ])

    const { me } = await runAuthenticatedQuery(query, {
      meLoader: jest.fn().mockResolvedValue({}),
      artistLoader,
      artworkLoader,
    })

    expect(me.framed.newArtists).toEqual([
      { name: "Artist wifredo-lam" },
      { name: "Artist tracey-emin" },
    ])
    expect(me.framed.hero).toHaveLength(2)
    expect(me.framed.topArtist.featureArtwork).toBeNull()
  })

  it("returns null for a year without a review", async () => {
    const { me } = await runAuthenticatedQuery(
      gql`
        {
          me {
            framed(year: 2025) {
              year
            }
          }
        }
      `,
      { meLoader: jest.fn().mockResolvedValue({}) }
    )

    expect(me.framed).toBeNull()
  })
})

describe("formatFramedCount", () => {
  it("shows counts under the floor as “<floor”", () => {
    expect(formatFramedCount({ count: 9, floor: 10 })).toEqual("<10")
    expect(formatFramedCount({ count: 29, floor: 30 })).toEqual("<30")
  })

  it("shows counts at or above the floor with thousands separators", () => {
    expect(formatFramedCount({ count: 10, floor: 10 })).toEqual("10")
    expect(formatFramedCount({ count: 1284, floor: 10 })).toEqual("1,284")
  })
})
