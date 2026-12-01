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
    email: { type: GraphQLString },
  },
})

const partnerUsersConnectionType = connectionWithCursorInfo({
  nodeType: PartnerUserType,
})

export const PartnerUsersConnection = {
  description:
    "Users with ArtOS access to this partner. Null when the viewer may not list them.",
  type: partnerUsersConnectionType.connectionType,
  args: pageable(),
  resolve: async ({ _id }, args, { partnerPermissionGrantsLoader }) => {
    if (!partnerPermissionGrantsLoader) return null

    const { page, size, offset } = convertConnectionArgsToGravityArgs(args)

    try {
      const { body, headers } = await partnerPermissionGrantsLoader({
        partner_id: _id,
        page,
        size,
        total_count: true,
      })

      const users = body.map(({ user }) => user).filter(Boolean)

      return paginationResolver({
        totalCount: parseInt(headers["x-total-count"] || "0", 10),
        offset,
        page,
        size,
        body: users,
        args,
      })
    } catch (error) {
      if (error.statusCode === 403 || error.statusCode === 404) return null
      throw error
    }
  },
}
