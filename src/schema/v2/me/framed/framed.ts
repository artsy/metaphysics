import { uniqBy } from "lodash"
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
import { tokenIfPropagatable } from "lib/apis/vortex"
import { loadVortexForUser } from "lib/loadVortexForUser"
import { error as logError } from "lib/loggers"
import { ArtistType } from "schema/v2/artist/index"
import { ArtworkType } from "schema/v2/artwork"
import {
  FramedContent,
  FramedYearRow,
  framedContentFromRow,
} from "schema/v2/me/framed/framedContent"
import {
  formatFramedCount,
  parseFramedCount,
} from "schema/v2/me/framed/formatFramedCount"

const HERO_SIZE = 3
const RAIL_SIZE = 3
/** Ask for a few more than needed: some may be unlisted or unpublished by now */
const RAIL_CANDIDATES = 10
const MOST_LOVED_SLUG = "most-loved"

/**
 * Anything other than “not found” is an outage worth knowing about: the page
 * still degrades to blanks, but it shouldn’t do so silently.
 */
const logUnexpected = (error: any, what: string) => {
  if (error?.statusCode === 404) return
  logError(`[framed] ${what} failed: ${error?.message ?? error}`)
}

/** A missing artist or artwork drops out instead of failing the page. */
const loadOrNull = async <T>(
  loader: (id: string) => Promise<T>,
  id: string | null
): Promise<T | null> => {
  if (!id) return null
  try {
    return await loader(id)
  } catch (error) {
    logUnexpected(error, `loading ${id}`)
    return null
  }
}

const isPresent = <T>(value: T | null): value is T => value !== null

/** Unlisted and unpublished works are never shown, even if picked earlier */
const isShowable = (artwork: any): boolean => {
  return (
    Boolean(artwork) &&
    artwork.published !== false &&
    artwork.visibility_level !== "unlisted"
  )
}

/** IDs in order, without repeats or blanks */
const uniqueIds = (ids: Array<string | null>): string[] => {
  return Array.from(new Set(ids.filter(isPresent)))
}

const loadArtwork = async (
  id: string | null,
  { artworkLoader }: ResolverContext
) => {
  const artwork = await loadOrNull(artworkLoader, id)
  return isShowable(artwork) ? artwork : null
}

/** The wall's works, shared by `hero` and `wall` (the loader caches them) */
const loadWall = async (
  wall: FramedContent["wall"],
  context: ResolverContext
) => {
  const [
    firstDiscovery,
    newestAddition,
    centerpiece,
    commonThread,
  ] = await Promise.all([
    loadArtwork(wall.firstDiscoveryId, context),
    loadArtwork(wall.newestAdditionId, context),
    loadArtwork(wall.centerpieceId, context),
    loadArtwork(wall.commonThreadId, context),
  ])

  return { firstDiscovery, newestAddition, centerpiece, commonThread }
}

/** Artists never repeat */
const loadArtists = async (
  ids: Array<string | null>,
  { artistLoader }: ResolverContext
) => {
  const artists = await Promise.all(
    uniqueIds(ids).map((id) => loadOrNull(artistLoader, id))
  )
  return artists.filter(isPresent)
}

/** The top artist is never also a new artist */
const newArtistIdsFor = ({ topArtistId, newArtistIds }: FramedContent) => {
  return newArtistIds.filter((id) => id !== topArtistId)
}

interface FramedRail {
  artworks: any[]
  hasPersonalRecommendations: boolean
}

/** One rail per request, shared by `recommendations` and `hasPersonalRecommendations` */
const railsByRequest = new WeakMap<ResolverContext, Promise<FramedRail>>()

/**
 * “On to <next year>”: up to three “We Think You’ll Love” works, back-filled
 * from the Most Loved collection (the same for everyone).
 */
const loadRail = (context: ResolverContext): Promise<FramedRail> => {
  const cached = railsByRequest.get(context)
  if (cached) return cached

  const rail = (async () => {
    const personal = await loadPersonalRecommendations(context)
    const mostLoved =
      personal.length < RAIL_SIZE
        ? await loadMostLoved(context, {
            excludeIds: personal.map(({ _id }) => _id),
          })
        : []

    return {
      artworks: [...personal, ...mostLoved].slice(0, RAIL_SIZE),
      hasPersonalRecommendations: personal.length > 0,
    }
  })()

  railsByRequest.set(context, rail)
  return rail
}

/** The user’s “We Think You’ll Love” works (from Vortex, as on web), or none */
const loadPersonalRecommendations = async (
  context: ResolverContext
): Promise<any[]> => {
  const { artworksLoader, userID, xImpersonateUserID } = context
  if (!artworksLoader) return []

  try {
    const recommendations = await loadVortexForUser(
      context,
      "vortexArtworkRecommendationsLoader",
      { user_id: userID || xImpersonateUserID, limit: RAIL_CANDIDATES }
    )
    const ids = uniqueIds(recommendations.map(({ artwork_id }) => artwork_id))
    if (!ids.length) return []

    // `batched` keeps Vortex's ranking, so the top three are the best matches
    const artworks = await artworksLoader({ ids, batched: true })
    return artworks.filter(isShowable).slice(0, RAIL_SIZE)
  } catch (error) {
    logUnexpected(error, "loading recommendations")
    return []
  }
}

const loadMostLoved = async (
  context: ResolverContext,
  { excludeIds }: { excludeIds: string[] }
): Promise<any[]> => {
  const { filterArtworksLoader } = context.unauthenticatedLoaders
  if (!filterArtworksLoader) return []

  try {
    const { hits } = await filterArtworksLoader({
      marketing_collection_id: MOST_LOVED_SLUG,
      size: RAIL_CANDIDATES,
      sort: "-decayed_merch",
    })

    return (hits ?? []).filter((artwork: any) => {
      return isShowable(artwork) && !excludeIds.includes(artwork._id)
    })
  } catch (error) {
    logUnexpected(error, "loading Most Loved")
    return []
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
        resolve: async (_content, _args, context) => {
          const { hasPersonalRecommendations } = await loadRail(context)
          return hasPersonalRecommendations
        },
      },
      hero: {
        type: new GraphQLNonNull(
          new GraphQLList(new GraphQLNonNull(FramedHeroItemType))
        ),
        description:
          "The three works framed in the header: earliest save, most viewed, most recent save, then top medium, filled with the top artist and new artists when short.",
        resolve: async (content, _args, context) => {
          const [works, artists] = await Promise.all([
            loadWall(content.wall, context),
            loadArtists(
              [content.topArtistId, ...newArtistIdsFor(content)],
              context
            ),
          ])

          // The wall may repeat a work, but the header frames each one once
          const artworks = uniqBy(
            [
              works.firstDiscovery,
              works.centerpiece,
              works.newestAddition,
              works.commonThread,
            ].filter(isPresent),
            "_id"
          )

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
        resolve: (content, _args, context) =>
          loadArtists(newArtistIdsFor(content), context),
      },
      recommendations: {
        type: new GraphQLNonNull(
          new GraphQLList(new GraphQLNonNull(ArtworkType))
        ),
        description:
          "Up to three works for the “On to <next year>” rail: the user’s “We Think You’ll Love” works, back-filled from the Most Loved collection. Empty means hide the rail.",
        resolve: async (_content, _args, context) => {
          const { artworks } = await loadRail(context)
          return artworks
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
    "The user’s year in review. Null for a user outside that year’s audience.",
  args: {
    year: { type: new GraphQLNonNull(GraphQLInt) },
  },
  resolve: async (_parent, { year }, context) => {
    const { appToken, userID, xImpersonateUserID } = context

    // The impersonation header is unchecked and Vortex would be asked with
    // Metaphysics' own token, so only an email provider's app token may use it
    if (xImpersonateUserID && !tokenIfPropagatable(appToken)) return null

    const [row] = await loadVortexForUser<FramedYearRow>(
      context,
      "vortexFramedYearsLoader",
      { user_id: userID || xImpersonateUserID, year }
    )

    return row ? framedContentFromRow(row) : null
  },
}
