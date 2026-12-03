import {
  GraphQLEnumType,
  GraphQLFieldConfig,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql"
import { omitBy, isNil } from "lodash"
import { pageable } from "relay-cursor-paging"
import {
  connectionWithCursorInfo,
  paginationResolver,
} from "schema/v2/fields/pagination"
import { convertConnectionArgsToGravityArgs } from "lib/helpers"
import { ResolverContext } from "types/graphql"
import { InternalIDFields } from "../object_identification"
import { date } from "../fields/date"

export const CRMEmailIgnoreRuleKindEnum = new GraphQLEnumType({
  name: "CRMEmailIgnoreRuleKind",
  values: {
    SENDER_CONTAINS: {
      value: "sender_contains",
      description:
        "The pattern is found in the sender's address, ignoring case",
    },
  },
})

// A sender pattern that keeps mail out of the Mayola Inbox review queue. Rules
// apply to every partner.
export const CRMEmailIgnoreRuleType = new GraphQLObjectType<
  any,
  ResolverContext
>({
  name: "CRMEmailIgnoreRule",
  fields: () => ({
    ...InternalIDFields,
    kind: { type: new GraphQLNonNull(CRMEmailIgnoreRuleKindEnum) },
    pattern: {
      type: new GraphQLNonNull(GraphQLString),
      description: "Lowercased text matched against the sender's address",
    },
    createdByID: {
      type: GraphQLString,
      description: "The user who added the rule",
      resolve: ({ created_by_id }) => created_by_id,
    },
    createdAt: date(),
  }),
})

export const CRMEmailIgnoreRuleConnectionType = connectionWithCursorInfo({
  name: "CRMEmailIgnoreRule",
  nodeType: CRMEmailIgnoreRuleType,
}).connectionType

export const crmEmailIgnoreRulesConnection: GraphQLFieldConfig<
  any,
  ResolverContext
> = {
  type: CRMEmailIgnoreRuleConnectionType,
  description: "A connection of the email ignore rules",
  args: pageable({}),
  resolve: async (_root, args, { crmEmailIgnoreRulesLoader }) => {
    if (!crmEmailIgnoreRulesLoader) return null

    const { page, size, offset } = convertConnectionArgsToGravityArgs(args)

    const { body, headers } = await crmEmailIgnoreRulesLoader(
      omitBy({ total_count: true, size, offset }, isNil)
    )

    const totalCount = parseInt(headers["x-total-count"] || "0", 10)

    return paginationResolver({ totalCount, offset, page, size, body, args })
  },
}
