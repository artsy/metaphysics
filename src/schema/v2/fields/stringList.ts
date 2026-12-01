import { GraphQLList, GraphQLNonNull, GraphQLString } from "graphql"

export const StringList = new GraphQLNonNull(
  new GraphQLList(new GraphQLNonNull(GraphQLString))
)
