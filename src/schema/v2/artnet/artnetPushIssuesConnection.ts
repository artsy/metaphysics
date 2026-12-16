import {
  GraphQLFieldConfig,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql"
import { pageable } from "relay-cursor-paging"
import { convertConnectionArgsToGravityArgs } from "lib/helpers"
import { ResolverContext } from "types/graphql"
import {
  connectionWithCursorInfo,
  paginationResolver,
} from "../fields/pagination"
import { ArtworkType } from "../artwork"
import {
  ArtnetPushIssueGravityResponse,
  ArtnetPushIssueType,
} from "./artnetPushIssue"

interface ArtworkGravityResponse {
  _id: string
  [key: string]: unknown
}

interface ArtnetArtworkPushIssuesGravityResponse {
  artnet_artwork_id: string
  artnet_id: string | null
  artwork_id: string | null
  issues: ArtnetPushIssueGravityResponse[]
  _artwork?: ArtworkGravityResponse | null
}

const ArtnetArtworkPushIssuesType = new GraphQLObjectType<
  ArtnetArtworkPushIssuesGravityResponse,
  ResolverContext
>({
  name: "ArtnetArtworkPushIssues",
  description: "An artwork with open Artnet push issues.",
  fields: () => ({
    artnetArtworkID: {
      type: new GraphQLNonNull(GraphQLString),
      description: "Gravity's mirror of what Artnet holds for this artwork.",
      resolve: ({ artnet_artwork_id }) => artnet_artwork_id,
    },
    artnetID: {
      type: GraphQLString,
      description:
        "Artnet's own id for the artwork. Null when the Create that would have linked it did not go through.",
      resolve: ({ artnet_id }) => artnet_id,
    },
    artwork: {
      type: ArtworkType,
      description: "The Gravity artwork the issues belong to.",
      resolve: ({ _artwork }) => _artwork ?? null,
    },
    issues: {
      type: new GraphQLList(ArtnetPushIssueType),
      description: "The artwork's open issues, oldest first.",
      resolve: ({ issues }) => issues ?? [],
    },
  }),
})

const ArtnetPushIssuesConnectionType = connectionWithCursorInfo({
  name: "ArtnetArtworkPushIssues",
  nodeType: ArtnetArtworkPushIssuesType,
}).connectionType

export const ArtnetPushIssuesConnection: GraphQLFieldConfig<
  any,
  ResolverContext
> = {
  type: ArtnetPushIssuesConnectionType,
  description:
    "The partner's artworks with open Artnet push issues, most recently affected first. `totalCount` is the number of artworks, not the number of issues.",
  args: pageable({}),
  resolve: async (
    { id },
    args,
    { artnetPushIssuesLoader, partnerArtworksAllLoader }
  ) => {
    if (!artnetPushIssuesLoader || !partnerArtworksAllLoader) {
      throw new Error("You need to be signed in to perform this action")
    }

    const { page, size, offset } = convertConnectionArgsToGravityArgs(args)

    const { body, headers } = await artnetPushIssuesLoader({
      partner_id: id,
      page,
      size,
      total_count: true,
    })

    const totalCount = parseInt(headers["x-total-count"] || "0", 10)

    const artworkIDs = body
      .map((entry: ArtnetArtworkPushIssuesGravityResponse) => entry.artwork_id)
      .filter(Boolean)

    if (artworkIDs.length > 0) {
      const artworks: ArtworkGravityResponse[] = await partnerArtworksAllLoader(
        id,
        {
          artwork_id: artworkIDs,
          include_non_artsy_listed: true,
          size: artworkIDs.length,
        }
      )
        .then(({ body: artworks }) => artworks)
        .catch(() => [])
      const artworksByID = new Map(
        artworks.map((artwork) => [artwork._id, artwork])
      )

      body.forEach((entry: ArtnetArtworkPushIssuesGravityResponse) => {
        entry._artwork = entry.artwork_id
          ? artworksByID.get(entry.artwork_id) ?? null
          : null
      })
    }

    return paginationResolver({
      totalCount,
      offset,
      page,
      size,
      body,
      args,
    })
  },
}
