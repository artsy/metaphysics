import {
  GraphQLObjectType,
  GraphQLNonNull,
  GraphQLString,
  GraphQLBoolean,
} from "graphql"
import { ResolverContext } from "types/graphql"
import { IDFields } from "../object_identification"

export const ConversationMessageTemplateType = new GraphQLObjectType<
  any,
  ResolverContext
>({
  name: "ConversationMessageTemplate",
  fields: () => ({
    ...IDFields,
    title: {
      type: new GraphQLNonNull(GraphQLString),
    },
    description: {
      type: GraphQLString,
    },
    body: {
      type: new GraphQLNonNull(GraphQLString),
    },
    currentVersionId: {
      type: new GraphQLNonNull(GraphQLString),
      resolve: ({ current_version_id }) => current_version_id,
    },
    sourceExampleId: {
      type: GraphQLString,
      resolve: ({ source_example_id }) => source_example_id,
    },
    isDeleted: {
      type: new GraphQLNonNull(GraphQLBoolean),
      resolve: ({ is_deleted }) => is_deleted ?? false,
    },
  }),
})
