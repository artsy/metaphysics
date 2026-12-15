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
import { PartnerListPublicationType } from "schema/v2/partnerListPublication"

interface Input {
  partnerListID: string
  publicationID?: string
}

const SuccessType = new GraphQLObjectType<any, ResolverContext>({
  name: "DeletePartnerListPublicationCoverImageSuccess",
  isTypeOf: (data) => data.id,
  fields: () => ({
    partnerListPublication: {
      type: PartnerListPublicationType,
      resolve: (publication) => publication,
    },
  }),
})

const FailureType = new GraphQLObjectType<any, ResolverContext>({
  name: "DeletePartnerListPublicationCoverImageFailure",
  isTypeOf: (data) => data._type === "GravityMutationError",
  fields: () => ({
    mutationError: {
      type: GravityMutationErrorType,
      resolve: (err) => err,
    },
  }),
})

const ResponseOrErrorType = new GraphQLUnionType({
  name: "DeletePartnerListPublicationCoverImageResponseOrError",
  types: [SuccessType, FailureType],
})

export const deletePartnerListPublicationCoverImageMutation = mutationWithClientMutationId<
  Input,
  any,
  ResolverContext
>({
  name: "DeletePartnerListPublicationCoverImageMutation",
  description: "Removes a viewing room's cover image.",
  inputFields: {
    partnerListID: {
      type: new GraphQLNonNull(GraphQLString),
      description:
        "The ID of the viewing room's partner list (a collection, event or viewing room).",
    },
    publicationID: {
      type: GraphQLString,
      description:
        "The room to remove the cover from. Omit it to act on the list's first room.",
    },
  },
  outputFields: {
    partnerListPublicationOrError: {
      type: ResponseOrErrorType,
      description:
        "On success: the partner list publication. On error: the error that occurred.",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async (
    { partnerListID, publicationID },
    {
      deletePartnerListPublicationCoverImageLoader,
      deletePartnerListPublicationCoverImageByIDLoader,
    }
  ) => {
    // With a publicationID this removes the cover of that room; without one, of
    // the list's first room, as before lists could have several.
    const remove = publicationID
      ? deletePartnerListPublicationCoverImageByIDLoader &&
        (() =>
          deletePartnerListPublicationCoverImageByIDLoader({
            partnerListID,
            publicationID,
          }))
      : deletePartnerListPublicationCoverImageLoader &&
        (() => deletePartnerListPublicationCoverImageLoader(partnerListID))

    if (!remove) {
      return new Error("You need to be signed in to perform this action")
    }

    try {
      return await remove()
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
