import {
  GraphQLFieldConfig,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql"
import { ResolverContext } from "types/graphql"
import { ArtistType } from "schema/v2/artist/index"
import { ArtworkType } from "schema/v2/artwork"
import {
  FRAMED_SAMPLE_CONTENT,
  FramedContent,
} from "schema/v2/me/framed/framedSampleContent"
import { formatFramedCount } from "schema/v2/me/framed/formatFramedCount"

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

/** A missing or unpublished artist or artwork drops out instead of failing the page. */
const loadOrNull = async <T>(
  loader: (id: string) => Promise<T>,
  id: string
): Promise<T | null> => {
  try {
    return await loader(id)
  } catch {
    return null
  }
}

const FramedStatsType = new GraphQLObjectType<
  FramedContent["stats"],
  ResolverContext
>({
  name: "FramedStats",
  fields: () => ({
    activeDays: {
      type: new GraphQLNonNull(GraphQLString),
      description: "Days with a session, for display, e.g. “94” or “<30”.",
      resolve: ({ activeDaysCount }) =>
        formatFramedCount({ count: activeDaysCount, floor: 30 }),
    },
    activeDaysCount: {
      type: new GraphQLNonNull(GraphQLInt),
      description: "Days with a session in the year.",
      resolve: ({ activeDaysCount }) => activeDaysCount,
    },
    artistsEngaged: {
      type: new GraphQLNonNull(GraphQLString),
      description:
        "Distinct artists engaged with, for display, e.g. “163” or “<10”.",
      resolve: ({ artistsEngagedCount }) =>
        formatFramedCount({ count: artistsEngagedCount, floor: 10 }),
    },
    artistsEngagedCount: {
      type: new GraphQLNonNull(GraphQLInt),
      description: "Distinct artists engaged with in the year.",
      resolve: ({ artistsEngagedCount }) => artistsEngagedCount,
    },
    artworksViewed: {
      type: new GraphQLNonNull(GraphQLString),
      description:
        "Distinct artworks viewed, for display, e.g. “1,284” or “<10”.",
      resolve: ({ artworksViewedCount }) =>
        formatFramedCount({ count: artworksViewedCount, floor: 10 }),
    },
    artworksViewedCount: {
      type: new GraphQLNonNull(GraphQLInt),
      description: "Distinct artworks viewed in the year.",
      resolve: ({ artworksViewedCount }) => artworksViewedCount,
    },
    busiestMonth: {
      type: GraphQLString,
      description: "Month with the most sessions, e.g. “October”.",
      resolve: ({ busiestMonth }) => MONTHS[busiestMonth - 1] ?? null,
    },
  }),
})

const FramedHeroItemType = new GraphQLObjectType<any, ResolverContext>({
  name: "FramedHeroItem",
  description:
    "One of the three header works. Normally an artwork; when the user is short on works, an artist shown with their image.",
  fields: () => ({
    artist: {
      type: ArtistType,
      description: "Set when this slot falls back to an artist.",
      resolve: ({ artist }) => artist ?? null,
    },
    artwork: {
      type: ArtworkType,
      description: "Set when this slot is an artwork.",
      resolve: ({ artwork }) => artwork ?? null,
    },
  }),
})

const FramedTopArtistType = new GraphQLObjectType<
  FramedContent["topArtist"],
  ResolverContext
>({
  name: "FramedTopArtist",
  fields: () => ({
    artist: {
      type: ArtistType,
      description: "The user’s top artist of the year.",
      resolve: ({ artistSlug }, _args, { artistLoader }) =>
        loadOrNull(artistLoader, artistSlug),
    },
    featureArtwork: {
      type: ArtworkType,
      description: "A work by the top artist to feature beside them.",
      resolve: ({ featureArtworkSlug }, _args, { artworkLoader }) =>
        loadOrNull(artworkLoader, featureArtworkSlug),
    },
  }),
})

const FramedWallType = new GraphQLObjectType<
  FramedContent["wall"],
  ResolverContext
>({
  name: "FramedWall",
  description: "The gallery wall. The same work may fill more than one slot.",
  fields: () => ({
    centerpiece: {
      type: ArtworkType,
      description: "The work the user kept coming back to (most viewed).",
      resolve: ({ centerpieceSlug }, _args, { artworkLoader }) =>
        loadOrNull(artworkLoader, centerpieceSlug),
    },
    commonThread: {
      type: ArtworkType,
      description: "A work in the user’s most-saved medium.",
      resolve: ({ commonThreadSlug }, _args, { artworkLoader }) =>
        loadOrNull(artworkLoader, commonThreadSlug),
    },
    firstDiscovery: {
      type: ArtworkType,
      description: "The user’s earliest save of the year.",
      resolve: ({ firstDiscoverySlug }, _args, { artworkLoader }) =>
        loadOrNull(artworkLoader, firstDiscoverySlug),
    },
    newestAddition: {
      type: ArtworkType,
      description: "The user’s most recent save of the year.",
      resolve: ({ newestAdditionSlug }, _args, { artworkLoader }) =>
        loadOrNull(artworkLoader, newestAdditionSlug),
    },
  }),
})

export const FramedType = new GraphQLObjectType<FramedContent, ResolverContext>(
  {
    name: "Framed",
    description: "A user’s “Your <year>, Framed” year in review.",
    fields: () => ({
      hero: {
        type: new GraphQLNonNull(
          new GraphQLList(new GraphQLNonNull(FramedHeroItemType))
        ),
        description: "The three works framed in the header, left to right.",
        resolve: async ({ hero }, _args, { artistLoader, artworkLoader }) => {
          const items = await Promise.all(
            hero.map(async (slot) => {
              if ("artworkSlug" in slot) {
                const artwork = await loadOrNull(
                  artworkLoader,
                  slot.artworkSlug
                )
                return artwork && { artwork }
              }
              const artist = await loadOrNull(artistLoader, slot.artistSlug)
              return artist && { artist }
            })
          )
          return items.filter(Boolean)
        },
      },
      newArtists: {
        type: new GraphQLNonNull(
          new GraphQLList(new GraphQLNonNull(ArtistType))
        ),
        description:
          "Artists the user followed for the first time this year: two or three, newest first.",
        resolve: async ({ newArtistSlugs }, _args, { artistLoader }) => {
          const artists = await Promise.all(
            newArtistSlugs.map((slug) => loadOrNull(artistLoader, slug))
          )
          return artists.filter(Boolean)
        },
      },
      recommendations: {
        type: new GraphQLNonNull(
          new GraphQLList(new GraphQLNonNull(ArtworkType))
        ),
        description: "Works for the “On to <next year>” rail.",
        resolve: async ({ recommendationSlugs }, _args, { artworkLoader }) => {
          const artworks = await Promise.all(
            recommendationSlugs.map((slug) => loadOrNull(artworkLoader, slug))
          )
          return artworks.filter(Boolean)
        },
      },
      stats: {
        type: new GraphQLNonNull(FramedStatsType),
        resolve: ({ stats }) => stats,
      },
      topArtist: {
        type: new GraphQLNonNull(FramedTopArtistType),
        resolve: ({ topArtist }) => topArtist,
      },
      topMedium: {
        type: GraphQLString,
        description:
          "The user’s most-saved medium, cleaned up for display, e.g. “photography” or “uncategorizable”.",
        resolve: ({ topMedium }) => topMedium,
      },
      wall: {
        type: new GraphQLNonNull(FramedWallType),
        resolve: ({ wall }) => wall,
      },
      year: {
        type: new GraphQLNonNull(GraphQLInt),
        resolve: ({ year }) => year,
      },
    }),
  }
)

export const Framed: GraphQLFieldConfig<void, ResolverContext> = {
  type: FramedType,
  description:
    "The user’s year in review. Null for years without one. Serves sample content to every user until per-user data is available.",
  args: {
    year: { type: new GraphQLNonNull(GraphQLInt) },
  },
  resolve: (_parent, { year }) => {
    if (year !== FRAMED_SAMPLE_CONTENT.year) return null
    return FRAMED_SAMPLE_CONTENT
  },
}
