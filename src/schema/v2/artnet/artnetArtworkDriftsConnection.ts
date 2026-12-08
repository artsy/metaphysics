import {
  GraphQLFieldConfig,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql"
import { GraphQLList } from "graphql"
import { pageable } from "relay-cursor-paging"
import { convertConnectionArgsToGravityArgs } from "lib/helpers"
import { ResolverContext } from "types/graphql"
import {
  connectionWithCursorInfo,
  paginationResolver,
} from "../fields/pagination"
import { ArtworkType } from "../artwork"
import { ArtnetDriftIssueType } from "./artnetDrift"

const ArtnetArtworkDriftType = new GraphQLObjectType<any, ResolverContext>({
  name: "ArtnetArtworkDrift",
  description:
    "An artwork Artnet probably does not hold what Gravity says it does, and every push still unaccounted for. Gravity records a push the moment Artnet accepts it, before Artnet has done the work, so a push Artnet rejected, never answered for, or that Gravity gave up on leaves the two disagreeing with nothing on the artwork to say so.",
  fields: () => ({
    artnetArtworkID: {
      type: new GraphQLNonNull(GraphQLString),
      description: "Gravity's mirror of what Artnet holds for this artwork.",
      resolve: ({ artnet_artwork_id }) => artnet_artwork_id,
    },
    artnetID: {
      type: GraphQLString,
      description:
        "Artnet's own id for the artwork. Null when the Create that would have linked it never came back.",
      resolve: ({ artnet_id }) => artnet_id,
    },
    artwork: {
      type: ArtworkType,
      description: "The Gravity artwork the drifted record belongs to.",
      resolve: async ({ artwork_id }, _args, { artworkLoader }) => {
        if (!artwork_id) return null
        try {
          return await artworkLoader(artwork_id)
        } catch (error) {
          if (error.statusCode === 404) return null
          throw error
        }
      },
    },
    issues: {
      type: new GraphQLList(ArtnetDriftIssueType),
      description:
        "One entry per push still unaccounted for, most recent first. Artnet attaches its messages to a push rather than to a field, so every field that push carried is listed together.",
      resolve: ({ issues }) => issues ?? [],
    },
  }),
})

const ArtnetArtworkDriftsConnectionType = connectionWithCursorInfo({
  name: "ArtnetArtworkDrift",
  nodeType: ArtnetArtworkDriftType,
}).connectionType

export const ArtnetArtworkDriftsConnection: GraphQLFieldConfig<
  any,
  ResolverContext
> = {
  type: ArtnetArtworkDriftsConnectionType,
  description:
    "The partner's artworks whose pushes to Artnet did not land. Computed from Gravity's push ledger on every request rather than stored, so an entry drops off as soon as a later push carrying the same field comes back cleanly — there is no flag to acknowledge. `totalCount` is the number of artworks outstanding, not the number of issues.",
  args: pageable({}),
  resolve: async ({ id }, args, { artnetArtworkDriftsLoader }) => {
    if (!artnetArtworkDriftsLoader) {
      throw new Error("You need to be signed in to perform this action")
    }

    const { page, size, offset } = convertConnectionArgsToGravityArgs(args)

    const { body, headers } = await artnetArtworkDriftsLoader({
      partner_id: id,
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
    })
  },
}
