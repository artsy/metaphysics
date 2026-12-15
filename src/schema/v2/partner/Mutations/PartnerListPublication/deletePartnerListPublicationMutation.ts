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

interface DeletePartnerListPublicationMutationInputProps {
  partnerListID: string
  publicationID: string
}

const SuccessType = new GraphQLObjectType<any, ResolverContext>({
  name: "DeletePartnerListPublicationSuccess",
  isTypeOf: (data) => data.id,
  fields: () => ({
    partnerListPublication: {
      type: PartnerListPublicationType,
      description: "The room that was deleted.",
      resolve: (publication) => publication,
    },
  }),
})

const FailureType = new GraphQLObjectType<any, ResolverContext>({
  name: "DeletePartnerListPublicationFailure",
  isTypeOf: (data) => data._type === "GravityMutationError",
  fields: () => ({
    mutationError: {
      type: GravityMutationErrorType,
      resolve: (err) => err,
    },
  }),
})

const ResponseOrErrorType = new GraphQLUnionType({
  name: "DeletePartnerListPublicationResponseOrError",
  types: [SuccessType, FailureType],
})

export const deletePartnerListPublicationMutation = mutationWithClientMutationId<
  DeletePartnerListPublicationMutationInputProps,
  any,
  ResolverContext
>({
  name: "DeletePartnerListPublicationMutation",
  description:
    "Deletes one viewing room of a collection or event. Its link stops working; the list and its artworks stay.",
  inputFields: {
    partnerListID: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The ID of the collection or event the room belongs to.",
    },
    publicationID: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The ID of the room to delete.",
    },
  },
  outputFields: {
    partnerListPublicationOrError: {
      type: ResponseOrErrorType,
      description:
        "On success: the deleted room. On error: the error that occurred.",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async (
    { partnerListID, publicationID },
    { deletePartnerListPublicationLoader }
  ) => {
    if (!deletePartnerListPublicationLoader) {
      return new Error("You need to be signed in to perform this action")
    }

    try {
      return await deletePartnerListPublicationLoader({
        partnerListID,
        publicationID,
      })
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
