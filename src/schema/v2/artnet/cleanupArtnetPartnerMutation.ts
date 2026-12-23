import {
  GraphQLBoolean,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
  GraphQLUnionType,
} from "graphql"
import { mutationWithClientMutationId } from "graphql-relay"
import { ResolverContext } from "types/graphql"
import {
  formatGravityError,
  GravityMutationErrorType,
} from "lib/gravityErrorHandler"

const SuccessType = new GraphQLObjectType<any, ResolverContext>({
  name: "CleanupArtnetPartnerSuccess",
  isTypeOf: (data) => data._type !== "GravityMutationError",
  fields: () => ({
    isQueued: {
      type: new GraphQLNonNull(GraphQLBoolean),
      resolve: ({ queued }) => !!queued,
    },
  }),
})

const FailureType = new GraphQLObjectType<any, ResolverContext>({
  name: "CleanupArtnetPartnerFailure",
  isTypeOf: (data) => data._type === "GravityMutationError",
  fields: () => ({
    mutationError: {
      type: GravityMutationErrorType,
      resolve: (err) => err,
    },
  }),
})

const ResponseOrErrorType = new GraphQLUnionType({
  name: "CleanupArtnetPartnerResponseOrError",
  types: [SuccessType, FailureType],
})

export const cleanupArtnetPartnerMutation = mutationWithClientMutationId<
  any,
  any,
  ResolverContext
>({
  name: "CleanupArtnetPartner",
  description:
    "Partner support and ArtOS support only. Queue a job that undoes every Artnet import for a partner so it can be run again from scratch. Hard-deletes imported artworks, so Gravity only allows it where the cleanup flag is on (staging).",
  inputFields: {
    partnerID: {
      type: new GraphQLNonNull(GraphQLString),
    },
  },
  outputFields: {
    cleanupArtnetPartnerOrError: {
      type: ResponseOrErrorType,
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async (
    { partnerID },
    { cleanupArtnetPartnerLoader }
  ) => {
    if (!cleanupArtnetPartnerLoader) {
      throw new Error("This operation requires an `X-Access-Token` header.")
    }

    try {
      return await cleanupArtnetPartnerLoader({ partner_id: partnerID })
    } catch (error) {
      const formattedErr = formatGravityError(error)
      if (formattedErr) {
        return { ...formattedErr, _type: "GravityMutationError" }
      } else {
        throw new Error(error)
      }
    }
  },
})
