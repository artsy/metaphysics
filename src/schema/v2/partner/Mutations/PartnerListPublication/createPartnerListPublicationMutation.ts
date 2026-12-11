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
import {
  buildPartnerListPublicationGravityArgs,
  PartnerListPublicationInputProps,
  partnerListPublicationInputFields,
} from "./partnerListPublicationInput"

interface CreatePartnerListPublicationMutationInputProps
  extends PartnerListPublicationInputProps {
  partnerListID: string
}

const SuccessType = new GraphQLObjectType<any, ResolverContext>({
  name: "CreatePartnerListPublicationSuccess",
  isTypeOf: (data) => data.id,
  fields: () => ({
    partnerListPublication: {
      type: PartnerListPublicationType,
      resolve: (publication) => publication,
    },
  }),
})

const FailureType = new GraphQLObjectType<any, ResolverContext>({
  name: "CreatePartnerListPublicationFailure",
  isTypeOf: (data) => data._type === "GravityMutationError",
  fields: () => ({
    mutationError: {
      type: GravityMutationErrorType,
      resolve: (err) => err,
    },
  }),
})

const ResponseOrErrorType = new GraphQLUnionType({
  name: "CreatePartnerListPublicationResponseOrError",
  types: [SuccessType, FailureType],
})

export const createPartnerListPublicationMutation = mutationWithClientMutationId<
  CreatePartnerListPublicationMutationInputProps,
  any,
  ResolverContext
>({
  name: "CreatePartnerListPublicationMutation",
  description:
    "Adds a viewing room to a collection or event and publishes it. A list can have several rooms, each with its own link.",
  inputFields: {
    partnerListID: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The ID of the collection or event to add a room to.",
    },
    ...partnerListPublicationInputFields,
  },
  outputFields: {
    partnerListPublicationOrError: {
      type: ResponseOrErrorType,
      description:
        "On success: the new room. On error: the error that occurred.",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async (
    { partnerListID, ...input },
    { createPartnerListPublicationLoader }
  ) => {
    if (!createPartnerListPublicationLoader) {
      return new Error("You need to be signed in to perform this action")
    }

    try {
      return await createPartnerListPublicationLoader(
        partnerListID,
        buildPartnerListPublicationGravityArgs(input)
      )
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
