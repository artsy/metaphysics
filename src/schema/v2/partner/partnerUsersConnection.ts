import { GraphQLObjectType, GraphQLString } from "graphql"
import {
  connectionWithCursorInfo,
  paginationResolver,
} from "schema/v2/fields/pagination"
import { convertConnectionArgsToGravityArgs } from "lib/helpers"
import { InternalIDFields } from "schema/v2/object_identification"
import { pageable } from "relay-cursor-paging"
import { ResolverContext } from "types/graphql"

export const PartnerUserType = new GraphQLObjectType<any, ResolverContext>({
  name: "PartnerUser",
  description: "A user with ArtOS access to a partner.",
  fields: {
    ...InternalIDFields,
    name: { type: GraphQLString },
  },
})

const partnerUsersConnectionType = connectionWithCursorInfo({
  nodeType: PartnerUserType,
})

export const PartnerUsersConnection = {
  description:
    "Users with ArtOS access to this partner. Null unless the viewer has ArtOS access to the partner.",
  type: partnerUsersConnectionType.connectionType,
  args: pageable(),
  resolve: async ({ _id }, args, { partnerPermissionGrantMembersLoader }) => {
    if (!partnerPermissionGrantMembersLoader) return null

    const { page, size, offset } = convertConnectionArgsToGravityArgs(args)

    try {
      const { body, headers } = await partnerPermissionGrantMembersLoader({
        partner_id: _id,
        page,
        size,
        total_count: true,
      })

      return paginationResolver({
        totalCount: parseInt(headers["x-total-count"] || "0", 10),
        offset,
        page,
        size,
        body,
        args,
      })
    } catch (error) {
      if (error.statusCode === 403 || error.statusCode === 404) return null
      throw error
    }
  },
}
