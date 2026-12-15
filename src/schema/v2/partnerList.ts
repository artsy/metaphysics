import {
  GraphQLBoolean,
  GraphQLEnumType,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql"
import { pageable } from "relay-cursor-paging"
import { convertConnectionArgsToGravityArgs } from "lib/helpers"
import { ResolverContext } from "types/graphql"
import { InternalIDFields } from "./object_identification"
import { FairType } from "./fair"
import { date } from "./fields/date"
import {
  connectionWithCursorInfo,
  paginationResolver,
} from "./fields/pagination"
import { PartnerListPublicationType } from "./partnerListPublication"

export const PartnerListTypeEnum = new GraphQLEnumType({
  name: "PartnerListTypeEnum",
  values: {
    SHOW: { value: "show" },
    FAIR: { value: "fair" },
    PRIVATE_VIEWING_ROOM: { value: "private_viewing_room" },
    OTHER: { value: "other" },
  },
})

export const PartnerListDistributionStatusEnum = new GraphQLEnumType({
  name: "PartnerListDistributionStatusEnum",
  values: {
    NONE: {
      value: "none",
      description: "Not linked to a show. Only in ArtOS, not synced.",
    },
    DRAFT: {
      value: "draft",
      description: "Linked to a show that is not live on Artsy.",
    },
    PUBLISHED: {
      value: "published",
      description: "Linked to a show that is live on Artsy.",
    },
  },
})

const PartnerListArtworkImpactType = new GraphQLObjectType<
  any,
  ResolverContext
>({
  name: "PartnerListArtworkImpact",
  description:
    "What adding artworks to a list would publish, used to warn before adding.",
  fields: {
    distributionStatus: {
      type: new GraphQLNonNull(PartnerListDistributionStatusEnum),
      resolve: ({ distribution_status }) => distribution_status ?? "none",
    },
    privateCount: {
      type: new GraphQLNonNull(GraphQLInt),
      resolve: ({ private_count }) => private_count,
    },
    unlistedCount: {
      type: new GraphQLNonNull(GraphQLInt),
      resolve: ({ unlisted_count }) => unlisted_count,
    },
    affectedCount: {
      type: new GraphQLNonNull(GraphQLInt),
      description:
        "Artworks that will be published (published show) or added to the platform (draft show). Zero when the list is not syncing.",
      resolve: ({ affected_count }) => affected_count,
    },
  },
})

export const PartnerListType = new GraphQLObjectType<any, ResolverContext>({
  name: "PartnerList",
  fields: () => {
    // Defer import to avoid circular dependency
    const { ArtworkType } = require("./artwork")

    const PartnerListArtworkConnection = connectionWithCursorInfo({
      name: "PartnerListArtwork",
      nodeType: ArtworkType,
      edgeFields: {
        position: {
          type: new GraphQLNonNull(GraphQLInt),
          resolve: ({ position }) => position,
        },
      },
    })

    return {
      ...InternalIDFields,
      name: {
        type: new GraphQLNonNull(GraphQLString),
      },
      listType: {
        type: new GraphQLNonNull(PartnerListTypeEnum),
        resolve: ({ list_type }) => list_type,
      },
      artworksCount: {
        type: new GraphQLNonNull(GraphQLInt),
        resolve: ({ artworks_count }) => artworks_count,
      },
      startAt: date(({ start_at }) => start_at),
      endAt: date(({ end_at }) => end_at),
      partnerShowID: {
        type: GraphQLString,
        resolve: ({ partner_show_id }) => partner_show_id,
      },
      fair: {
        type: FairType,
        resolve: async ({ fair_id }, _args, { fairLoader }) => {
          if (!fair_id) return null

          return fairLoader(fair_id)
        },
      },
      distributedAt: date(({ distributed_at }) => distributed_at),
      fairID: {
        type: GraphQLString,
        resolve: ({ fair_id }) => fair_id,
      },
      distributionStatus: {
        type: new GraphQLNonNull(PartnerListDistributionStatusEnum),
        description:
          "State of the list's linked show: none, draft (not live) or published (live on Artsy).",
        resolve: ({ distribution_status }) => distribution_status ?? "none",
      },
      syncConfirmationDismissed: {
        type: new GraphQLNonNull(GraphQLBoolean),
        description:
          "Whether the one-time confirmation before pushing edits to a listed show was dismissed.",
        resolve: ({ sync_confirmation_dismissed }) =>
          sync_confirmation_dismissed ?? false,
      },
      lastSyncedAt: date(({ last_synced_at }) => last_synced_at),
      artworkImpact: {
        type: PartnerListArtworkImpactType,
        description:
          "Previews what adding the given artworks would publish. Not resolvable through partnerListsConnection.",
        args: {
          artworkIDs: {
            type: new GraphQLNonNull(
              new GraphQLList(new GraphQLNonNull(GraphQLString))
            ),
          },
        },
        resolve: async (
          { id, _fromConnection, distribution_status },
          { artworkIDs },
          { partnerListArtworkImpactLoader }
        ) => {
          // Same N+1 guard as `publication` below — there's no batch endpoint
          // for artwork impact, so this refuses to resolve per node inside
          // partnerListsConnection.
          if (!partnerListArtworkImpactLoader || _fromConnection) return null

          // An empty array would be dropped from the query string entirely,
          // so answer locally rather than send Gravity a param-less request.
          if (artworkIDs.length === 0) {
            return {
              distribution_status,
              private_count: 0,
              unlisted_count: 0,
              affected_count: 0,
            }
          }

          return partnerListArtworkImpactLoader(id, {
            artwork_ids: artworkIDs,
          })
        },
      },
      createdAt: date(),
      updatedAt: date(),
      // published/passcodeProtected read from the `partner_list_publication`
      // key Gravity inlines on every PartnerList response (index, show,
      // mutation payloads) — unlike `publication` below, this never issues a
      // separate `partner_list/:id/publication` call, so it's safe to resolve
      // per node inside partnerListsConnection with no N+1.
      published: {
        type: GraphQLBoolean,
        description:
          "Whether this list's first viewing room is live. Null if no publication exists yet.",
        resolve: ({ partner_list_publication }) =>
          partner_list_publication?.published ?? null,
      },
      passcodeProtected: {
        type: GraphQLBoolean,
        description:
          "Whether this list's first viewing room is gated by a passcode. Null if no publication exists yet.",
        resolve: ({ partner_list_publication }) =>
          partner_list_publication?.passcode_protected ?? null,
      },
      publicationsCount: {
        type: GraphQLInt,
        description:
          "How many viewing rooms this list has. Unlike `publications`, it resolves per node inside partnerListsConnection, since Gravity inlines it on every PartnerList response. Null if Gravity doesn't send it.",
        resolve: ({ publications_count }) => publications_count ?? null,
      },
      publicationHref: {
        type: GraphQLString,
        description:
          "Public-facing path of this list's first viewing room, from the same inline key as published. Null if no publication exists yet.",
        resolve: ({ partner_list_publication }) => {
          const slug = partner_list_publication?.slug
          return slug ? `/private-viewing-room/${slug}` : null
        },
      },
      artworksConnection: {
        type: PartnerListArtworkConnection.connectionType,
        args: pageable({}),
        resolve: async ({ id }, args, { partnerListArtworksLoader }) => {
          if (!partnerListArtworksLoader) return null

          const { page, size, offset } = convertConnectionArgsToGravityArgs(
            args
          )

          const { body, headers } = await partnerListArtworksLoader(id, {
            page,
            size,
            total_count: true,
          })

          const totalCount = parseInt(headers["x-total-count"] || "0", 10)

          return paginationResolver({
            totalCount,
            offset,
            page,
            size,
            body,
            args,
            resolveNode: (node) => node.artwork,
          })
        },
      },
      publications: {
        type: new GraphQLList(new GraphQLNonNull(PartnerListPublicationType)),
        description:
          "Every viewing room of this collection or event, oldest first. Not resolvable through partnerListsConnection.",
        resolve: async (
          { id, _fromConnection },
          _args,
          { partnerListPublicationsLoader }
        ) => {
          if (!partnerListPublicationsLoader) return null

          // Same N+1 guard as `publication` below: Gravity has no endpoint that
          // returns the rooms of many lists at once.
          if (_fromConnection) return null

          return await partnerListPublicationsLoader(id)
        },
      },
      publication: {
        type: PartnerListPublicationType,
        description:
          "The first viewing room of this list, if one exists. Use `publications` for all of them. Not resolvable through partnerListsConnection.",
        resolve: async (
          { id, _fromConnection },
          _args,
          { partnerListPublicationLoader }
        ) => {
          if (!partnerListPublicationLoader) return null

          // A PartnerList could have at most one publication when this was
          // written (it now returns the first of its rooms), and there's no Gravity endpoint to
          // fetch publications for many lists at once — resolving this per
          // node in partnerListsConnection would be an N+1 (one Gravity call
          // per row on every page). There's no product need to list
          // publications in bulk, so instead of batching, this field simply
          // refuses to resolve when reached that way — see
          // Partner.partnerListsConnection's resolver, the only place
          // `_fromConnection` gets set. Every other access path (the single
          // `partnerList(id:)` lookup, and every PartnerList mutation
          // payload) is unflagged and resolves normally — inverted this way
          // on purpose so new single-list return sites don't have to
          // remember to opt in.
          if (_fromConnection) return null

          try {
            return await partnerListPublicationLoader(id)
          } catch (error) {
            if (error?.statusCode === 404) return null
            throw error
          }
        },
      },
    }
  },
})

export const partnerListConnection = connectionWithCursorInfo({
  nodeType: PartnerListType,
})
