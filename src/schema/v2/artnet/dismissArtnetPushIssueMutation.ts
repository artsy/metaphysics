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

interface DismissArtnetPushIssueMutationInputProps {
  id: string
}

const SuccessType = new GraphQLObjectType<any, ResolverContext>({
  name: "DismissArtnetPushIssueSuccess",
  isTypeOf: (data) => data._type !== "GravityMutationError",
  fields: () => ({
    artnetArtwork: {
      type: ArtnetArtworkType,
      description:
        "The ArtnetArtwork the issue belonged to, without it among its `pushIssues`.",
      resolve: (artnetArtwork) => artnetArtwork,
    },
  }),
})

const FailureType = new GraphQLObjectType<any, ResolverContext>({
  name: "DismissArtnetPushIssueFailure",
  isTypeOf: (data) => data._type === "GravityMutationError",
  fields: () => ({
    mutationError: {
      type: GravityMutationErrorType,
      resolve: (err) => err,
    },
  }),
})

const ResponseOrErrorType = new GraphQLUnionType({
  name: "DismissArtnetPushIssueResponseOrError",
  types: [SuccessType, FailureType],
})

export const dismissArtnetPushIssueMutation = mutationWithClientMutationId<
  DismissArtnetPushIssueMutationInputProps,
  any,
  ResolverContext
>({
  name: "DismissArtnetPushIssueMutation",
  description:
    "Dismisses an Artnet push issue so it is no longer listed as open. Nothing is pushed to Artnet. Dismissing an issue that is already closed does nothing.",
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
  mutateAndGetPayload: async ({ id }, { dismissArtnetPushIssueLoader }) => {
    if (!dismissArtnetPushIssueLoader) {
      throw new Error("You need to be signed in to perform this action")
    }

    try {
      return await dismissArtnetPushIssueLoader(id, {
        resolution: "dismissed",
      })
    } catch (error) {
      const formatted = formatGravityError(error)
      if (formatted) {
        return { ...formatted, _type: "GravityMutationError" }
      }
      throw error
    }
  },
})
