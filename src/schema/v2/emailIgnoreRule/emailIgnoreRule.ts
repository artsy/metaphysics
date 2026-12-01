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

export const EmailIgnoreRuleKindEnum = new GraphQLEnumType({
  name: "EmailIgnoreRuleKind",
  values: {
    SENDER_CONTAINS: {
      value: "sender_contains",
      description:
        "The pattern is found in the sender's address, ignoring case",
    },
  },
})

// A sender pattern that keeps mail out of the Inbox review queue. Rules with no
// partner are system rules that apply to every partner.
export const EmailIgnoreRuleType = new GraphQLObjectType<any, ResolverContext>({
  name: "EmailIgnoreRule",
  fields: () => ({
    ...InternalIDFields,
    partnerID: {
      type: GraphQLString,
      description: "Null for a system rule that applies to every partner",
      resolve: ({ partner_id }) => partner_id,
    },
    kind: { type: new GraphQLNonNull(EmailIgnoreRuleKindEnum) },
    pattern: {
      type: new GraphQLNonNull(GraphQLString),
      description: "Lowercased text matched against the sender's address",
    },
    createdByID: {
      type: GraphQLString,
      description: "The user who added the rule. Null when seeded.",
      resolve: ({ created_by_id }) => created_by_id,
    },
    createdAt: date(),
  }),
})

export const EmailIgnoreRuleConnectionType = connectionWithCursorInfo({
  name: "EmailIgnoreRule",
  nodeType: EmailIgnoreRuleType,
}).connectionType

export const emailIgnoreRulesConnection: GraphQLFieldConfig<
  any,
  ResolverContext
> = {
  type: EmailIgnoreRuleConnectionType,
  description: "A connection of the system email ignore rules",
  args: pageable({}),
  resolve: async (_root, args, { emailIgnoreRulesLoader }) => {
    if (!emailIgnoreRulesLoader) return null

    const { page, size, offset } = convertConnectionArgsToGravityArgs(args)

    const { body, headers } = await emailIgnoreRulesLoader(
      omitBy({ total_count: true, size, offset }, isNil)
    )

    const totalCount = parseInt(headers["x-total-count"] || "0", 10)

    return paginationResolver({ totalCount, offset, page, size, body, args })
  },
}
