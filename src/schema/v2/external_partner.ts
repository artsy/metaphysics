import { IDFields } from "./object_identification"

import { GraphQLString, GraphQLObjectType } from "graphql"
import { ResolverContext } from "types/graphql"

export const ExternalPartnerType = new GraphQLObjectType<any, ResolverContext>({
  name: "ExternalPartner",
  fields: () => {
    return {
      ...IDFields,
      city: {
        type: GraphQLString,
        resolve: ({ city }) => city,
      },
      name: {
        type: GraphQLString,
        resolve: ({ name }) => name.trim(),
      },
    }
  },
})
