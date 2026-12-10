import {
  GraphQLBoolean,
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
import {
  formatFramedCount,
  parseFramedCount,
} from "schema/v2/me/framed/formatFramedCount"

const HERO_SIZE = 3
const RAIL_SIZE = 3

/** A missing or unpublished artist or artwork drops out instead of failing the page. */
const loadOrNull = async <T>(
  loader: (id: string) => Promise<T>,
  id: string | null
): Promise<T | null> => {
  if (!id) return null
  try {
    return await loader(id)
  } catch {
    return null
  }
}

const isPresent = <T>(value: T | null): value is T => value !== null

const FramedStatsType = new GraphQLObjectType<
  FramedContent["stats"],
  ResolverContext
>({
  name: "FramedStats",
  fields: () => ({
    activeDays: {
      type: new GraphQLNonNull(GraphQLString),
      description: "Days with a session, for display, e.g. “94” or “<30”.",
      resolve: ({ daysActive }) =>
        formatFramedCount({ count: daysActive, floor: 30 }),
    },
    activeDaysCount: {
      type: GraphQLInt,
      description:
        "Days with a session in the year. Null when only bucketed (“Less than 30”).",
      resolve: ({ daysActive }) => parseFramedCount(daysActive),
    },
    artistsEngaged: {
      type: new GraphQLNonNull(GraphQLString),
      description:
        "Distinct artists engaged with, for display, e.g. “163” or “<10”.",
      resolve: ({ artistsViewed }) =>
        formatFramedCount({ count: artistsViewed, floor: 10 }),
    },
    artistsEngagedCount: {
      type: GraphQLInt,
      description:
        "Distinct artists engaged with in the year. Null when only bucketed (“Under 10”).",
      resolve: ({ artistsViewed }) => parseFramedCount(artistsViewed),
    },
    artworksViewed: {
      type: new GraphQLNonNull(GraphQLString),
      description:
        "Distinct artworks viewed, for display, e.g. “1,284” or “<10”.",
      resolve: ({ artworksViewed }) =>
        formatFramedCount({ count: artworksViewed, floor: 10 }),
    },
    artworksViewedCount: {
      type: GraphQLInt,
      description:
        "Distinct artworks viewed in the year. Null when only bucketed (“Under 10”).",
      resolve: ({ artworksViewed }) => parseFramedCount(artworksViewed),
    },
    busiestMonth: {
      type: GraphQLString,
      description: "Month with the most sessions, e.g. “October”.",
      resolve: ({ busiestMonth }) => busiestMonth,
    },
  }),
})

const FramedHeroItemType = new GraphQLObjectType<any, ResolverContext>({
  name: "FramedHeroItem",
  description:
    "One of the three header works. Normally an artwork; when the user is short on works, an artist (show their cover artwork).",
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

/** The wall's works, resolved once and shared by `hero` and `wall` */
const loadWall = async (
  wall: FramedContent["wall"],
  { artworkLoader }: ResolverContext
) => {
  const [
    firstDiscovery,
    newestAddition,
    centerpiece,
    commonThread,
  ] = await Promise.all([
    loadOrNull(artworkLoader, wall.firstDiscoveryId),
    loadOrNull(artworkLoader, wall.newestAdditionId),
    loadOrNull(artworkLoader, wall.centerpieceId),
    loadOrNull(artworkLoader, wall.commonThreadId),
  ])

  return { firstDiscovery, newestAddition, centerpiece, commonThread }
}

const loadArtists = async (
  ids: string[],
  { artistLoader }: ResolverContext
) => {
  const artists = await Promise.all(
    ids.map((id) => loadOrNull(artistLoader, id))
  )
  return artists.filter(isPresent)
}

const FramedWallType = new GraphQLObjectType<
  Awaited<ReturnType<typeof loadWall>>,
  ResolverContext
>({
  name: "FramedWall",
  description:
    "The gallery wall. A blank slot is null (skip it); the same work may fill more than one slot.",
  fields: () => ({
    centerpiece: {
      type: ArtworkType,
      description: "The work the user kept coming back to (most viewed).",
      resolve: ({ centerpiece }) => centerpiece,
    },
    commonThread: {
      type: ArtworkType,
      description: "A work in the user’s most-saved medium.",
      resolve: ({ commonThread }) => commonThread,
    },
    firstDiscovery: {
      type: ArtworkType,
      description: "The user’s earliest save of the year.",
      resolve: ({ firstDiscovery }) => firstDiscovery,
    },
    newestAddition: {
      type: ArtworkType,
      description: "The user’s most recent save of the year.",
      resolve: ({ newestAddition }) => newestAddition,
    },
  }),
})

export const FramedType = new GraphQLObjectType<FramedContent, ResolverContext>(
  {
    name: "Framed",
    description: "A user’s “Your <year>, Framed” year in review.",
    fields: () => ({
      firstName: {
        type: GraphQLString,
        description: "The name the page greets the user by.",
        resolve: ({ firstName }) => firstName,
      },
      hasPersonalRecommendations: {
        type: new GraphQLNonNull(GraphQLBoolean),
        description:
          "True when at least one recommendation is personal: show “See More for You” and link to the user’s recommendations. False: “See More”, linking to the Most Loved collection.",
        resolve: ({ recommendationIds }) => recommendationIds.length > 0,
      },
      hero: {
        type: new GraphQLNonNull(
          new GraphQLList(new GraphQLNonNull(FramedHeroItemType))
        ),
        description:
          "The three works framed in the header: earliest save, most viewed, most recent save, then top medium, filled with the top artist and new artists when short.",
        resolve: async (
          { wall, topArtistId, newArtistIds },
          _args,
          context
        ) => {
          const [works, artists] = await Promise.all([
            loadWall(wall, context),
            loadArtists([topArtistId, ...newArtistIds], context),
          ])

          const artworks = [
            works.firstDiscovery,
            works.centerpiece,
            works.newestAddition,
            works.commonThread,
          ].filter(isPresent)

          return [
            ...artworks.map((artwork) => ({ artwork })),
            ...artists.map((artist) => ({ artist })),
          ].slice(0, HERO_SIZE)
        },
      },
      newArtists: {
        type: new GraphQLNonNull(
          new GraphQLList(new GraphQLNonNull(ArtistType))
        ),
        description:
          "Artists the user followed for the first time this year: two or three, never the top artist.",
        resolve: ({ newArtistIds }, _args, context) =>
          loadArtists(newArtistIds, context),
      },
      recommendations: {
        type: new GraphQLNonNull(
          new GraphQLList(new GraphQLNonNull(ArtworkType))
        ),
        description:
          "Up to three works for the “On to <next year>” rail. Empty means hide the rail.",
        resolve: async ({ recommendationIds }, _args, { artworkLoader }) => {
          const artworks = await Promise.all(
            recommendationIds
              .slice(0, RAIL_SIZE)
              .map((id) => loadOrNull(artworkLoader, id))
          )
          return artworks.filter(isPresent)
        },
      },
      stats: {
        type: new GraphQLNonNull(FramedStatsType),
        resolve: ({ stats }) => stats,
      },
      topArtist: {
        type: ArtistType,
        description:
          "The user’s top artist of the year. Feature their `coverArtwork`.",
        resolve: ({ topArtistId }, _args, { artistLoader }) =>
          loadOrNull(artistLoader, topArtistId),
      },
      topMedium: {
        type: GraphQLString,
        description:
          "The user’s most-saved medium, cleaned up for display, e.g. “photography” or “uncategorizable”.",
        resolve: ({ topMedium }) => topMedium,
      },
      wall: {
        type: new GraphQLNonNull(FramedWallType),
        resolve: ({ wall }, _args, context) => loadWall(wall, context),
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
