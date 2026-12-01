import { GraphQLNonNull, GraphQLString } from "graphql"
import { mutationWithClientMutationId } from "graphql-relay"
import { ResolverContext } from "types/graphql"
import {
  NOT_SIGNED_IN,
  responseOrErrorType,
  withGravityMutationError,
} from "../crmContact/mutationHelpers"
import { EmailIgnoreRuleKindEnum, EmailIgnoreRuleType } from "./emailIgnoreRule"

const CreateResponseOrErrorType = responseOrErrorType({
  name: "CreateEmailIgnoreRule",
  payloadField: "emailIgnoreRule",
  payloadType: EmailIgnoreRuleType,
})

export const createEmailIgnoreRuleMutation = mutationWithClientMutationId<
  any,
  any,
  ResolverContext
>({
  name: "CreateEmailIgnoreRule",
  description:
    "Create a system email ignore rule. Senders matching it no longer reach the Inbox review queue.",
  inputFields: {
    pattern: {
      type: new GraphQLNonNull(GraphQLString),
      description: "Text to find in the sender's address, ignoring case",
    },
    kind: {
      type: EmailIgnoreRuleKindEnum,
      description: "Defaults to SENDER_CONTAINS",
    },
  },
  outputFields: {
    emailIgnoreRuleOrError: {
      type: CreateResponseOrErrorType,
      description: "On success: the created rule",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async (
    { pattern, kind },
    { createEmailIgnoreRuleLoader }
  ) => {
    if (!createEmailIgnoreRuleLoader) throw new Error(NOT_SIGNED_IN)

    return withGravityMutationError(() =>
      createEmailIgnoreRuleLoader({ pattern, kind })
    )
  },
})

const DeleteResponseOrErrorType = responseOrErrorType({
  name: "DeleteEmailIgnoreRule",
  payloadField: "emailIgnoreRule",
  payloadType: EmailIgnoreRuleType,
})

export const deleteEmailIgnoreRuleMutation = mutationWithClientMutationId<
  any,
  any,
  ResolverContext
>({
  name: "DeleteEmailIgnoreRule",
  description: "Delete a system email ignore rule.",
  inputFields: {
    id: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The internal ID of the rule",
    },
  },
  outputFields: {
    emailIgnoreRuleOrError: {
      type: DeleteResponseOrErrorType,
      description: "On success: the deleted rule",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async ({ id }, { deleteEmailIgnoreRuleLoader }) => {
    if (!deleteEmailIgnoreRuleLoader) throw new Error(NOT_SIGNED_IN)

    return withGravityMutationError(() => deleteEmailIgnoreRuleLoader(id))
  },
})
