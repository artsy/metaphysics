import {
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
  GraphQLUnionType,
} from "graphql"
import { mutationWithClientMutationId } from "graphql-relay"
import {
  formatGravityError,
  GravityMutationErrorType,
} from "lib/gravityErrorHandler"
import { ResolverContext } from "types/graphql"
import { ArtnetArtworkType } from "./artnetArtwork"

interface RetryArtnetPushIssueMutationInputProps {
  id: string
}

const SuccessType = new GraphQLObjectType<any, ResolverContext>({
  name: "RetryArtnetPushIssueSuccess",
  isTypeOf: (data) => data._type !== "GravityMutationError",
  fields: () => ({
    artnetArtwork: {
      type: ArtnetArtworkType,
      description:
        "The ArtnetArtwork the retry was pushed for. After a failed Create this is a new ArtnetArtwork replacing the old one.",
      resolve: (artnetArtwork) => artnetArtwork,
    },
  }),
})

const FailureType = new GraphQLObjectType<any, ResolverContext>({
  name: "RetryArtnetPushIssueFailure",
  isTypeOf: (data) => data._type === "GravityMutationError",
  fields: () => ({
    mutationError: {
      type: GravityMutationErrorType,
      resolve: (err) => err,
    },
  }),
})

const ResponseOrErrorType = new GraphQLUnionType({
  name: "RetryArtnetPushIssueResponseOrError",
  types: [SuccessType, FailureType],
})

export const retryArtnetPushIssueMutation = mutationWithClientMutationId<
  RetryArtnetPushIssueMutationInputProps,
  any,
  ResolverContext
>({
  name: "RetryArtnetPushIssueMutation",
  description:
    "Pushes again what an Artnet push issue is about: the field from inventory, the image, the publish state, the Delete, or the Create for an artwork Artnet never made. The issue is closed as retried, and the new push raises its own issue if it fails too. Fails when the issue is closed, is not `isRetryable`, or there turned out to be nothing to send. Requires the `X-Artnet-Token` and `X-Artnet-User-Id` headers.",
  inputFields: {
    id: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The ID of the ArtnetPushIssue.",
    },
  },
  outputFields: {
    artnetArtworkOrError: {
      type: ResponseOrErrorType,
      description:
        "On success: the ArtnetArtwork with its remaining open issues. On error: the error that occurred.",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async ({ id }, { retryArtnetPushIssueLoader }) => {
    if (!retryArtnetPushIssueLoader) {
      throw new Error("You need to be signed in to perform this action")
    }

    try {
      return await retryArtnetPushIssueLoader({ artnet_push_issue_id: id })
    } catch (error) {
      const formatted = formatGravityError(error)
      if (formatted) {
        return { ...formatted, _type: "GravityMutationError" }
      }
      throw error
    }
  },
})
