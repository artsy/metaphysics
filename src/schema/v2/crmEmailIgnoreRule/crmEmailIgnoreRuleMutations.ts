import { GraphQLNonNull, GraphQLString } from "graphql"
import { mutationWithClientMutationId } from "graphql-relay"
import { ResolverContext } from "types/graphql"
import {
  NOT_SIGNED_IN,
  responseOrErrorType,
  withGravityMutationError,
} from "../crmContact/mutationHelpers"
import {
  CRMEmailIgnoreRuleKindEnum,
  CRMEmailIgnoreRuleType,
} from "./crmEmailIgnoreRule"

const CreateResponseOrErrorType = responseOrErrorType({
  name: "CreateCRMEmailIgnoreRule",
  payloadField: "crmEmailIgnoreRule",
  payloadType: CRMEmailIgnoreRuleType,
})

export const createCRMEmailIgnoreRuleMutation = mutationWithClientMutationId<
  any,
  any,
  ResolverContext
>({
  name: "CreateCRMEmailIgnoreRule",
  description:
    "Create an email ignore rule. Senders matching it no longer reach the Inbox review queue.",
  inputFields: {
    pattern: {
      type: new GraphQLNonNull(GraphQLString),
      description: "Text to find in the sender's address, ignoring case",
    },
    kind: {
      type: CRMEmailIgnoreRuleKindEnum,
      description: "Defaults to SENDER_CONTAINS",
    },
  },
  outputFields: {
    crmEmailIgnoreRuleOrError: {
      type: CreateResponseOrErrorType,
      description: "On success: the created rule",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async (
    { pattern, kind },
    { createCRMEmailIgnoreRuleLoader }
  ) => {
    if (!createCRMEmailIgnoreRuleLoader) throw new Error(NOT_SIGNED_IN)

    return withGravityMutationError(() =>
      createCRMEmailIgnoreRuleLoader({ pattern, kind })
    )
  },
})

const DeleteResponseOrErrorType = responseOrErrorType({
  name: "DeleteCRMEmailIgnoreRule",
  payloadField: "crmEmailIgnoreRule",
  payloadType: CRMEmailIgnoreRuleType,
})

export const deleteCRMEmailIgnoreRuleMutation = mutationWithClientMutationId<
  any,
  any,
  ResolverContext
>({
  name: "DeleteCRMEmailIgnoreRule",
  description: "Delete an email ignore rule.",
  inputFields: {
    id: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The internal ID of the rule",
    },
  },
  outputFields: {
    crmEmailIgnoreRuleOrError: {
      type: DeleteResponseOrErrorType,
      description: "On success: the deleted rule",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async ({ id }, { deleteCRMEmailIgnoreRuleLoader }) => {
    if (!deleteCRMEmailIgnoreRuleLoader) throw new Error(NOT_SIGNED_IN)

    return withGravityMutationError(() => deleteCRMEmailIgnoreRuleLoader(id))
  },
})
