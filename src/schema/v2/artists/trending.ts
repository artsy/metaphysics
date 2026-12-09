import { keys, without } from "lodash"
import Artist from "../artist"
import { GraphQLObjectType, GraphQLList } from "graphql"
import { ResolverContext } from "types/graphql"

export const TrendingArtistsType = new GraphQLObjectType<any, ResolverContext>({
  name: "TrendingArtists",
  fields: () => ({
    artists: {
      type: new GraphQLList(Artist.type),
      resolve: (deltaResponse, _args, { artistLoader }) => {
        const ids = without(keys(deltaResponse), "cached", "context_type")
        return Promise.all(ids.map((id) => artistLoader(id)))
      },
    },
  }),
})
