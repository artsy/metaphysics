import { runAuthenticatedQuery } from "schema/v2/test/utils"
import gql from "lib/gql"
import {
  formatFramedCount,
  parseFramedCount,
} from "schema/v2/me/framed/formatFramedCount"
import { FRAMED_SAMPLE_CONTENT } from "schema/v2/me/framed/framedSampleContent"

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

const run = async (missing: string[] = []) => {
  const loaders = buildLoaders(missing)
  const { me } = await runAuthenticatedQuery(query, {
    meLoader: jest.fn().mockResolvedValue({}),
    ...loaders,
  })
  return { framed: me.framed, ...loaders }
}

describe("me.framed", () => {
  it("serves the sample content with artists and artworks from Gravity", async () => {
    const { framed, artistLoader, artworkLoader } = await run()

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
    expect(framed.recommendations).toHaveLength(3)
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
    const { framed } = await run([
      "wifredo-lam-animaux-fantastiques",
      "diambe-quando-eu-chegar-em-casa-ix",
      "tracey-emin-just-waiting-2022",
    ])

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
    const { framed } = await run([
      "kriss-munsya",
      "tracey-emin-just-waiting-2022",
    ])

    expect(framed.wall.newestAddition).toBeNull()
    expect(framed.wall.firstDiscovery).toEqual({
      title: "Title wifredo-lam-animaux-fantastiques",
    })
    expect(framed.newArtists).toEqual([
      { name: "Artist wifredo-lam" },
      { name: "Artist tracey-emin" },
    ])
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

  it("never repeats the top artist as a new artist in the sample", () => {
    expect(FRAMED_SAMPLE_CONTENT.newArtistIds).not.toContain(
      FRAMED_SAMPLE_CONTENT.topArtistId
    )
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
