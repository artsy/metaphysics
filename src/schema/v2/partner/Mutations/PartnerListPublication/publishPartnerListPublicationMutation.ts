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

interface PublishPartnerListPublicationMutationInputProps
  extends PartnerListPublicationInputProps {
  partnerListID: string
  publicationID?: string
}

const SuccessType = new GraphQLObjectType<any, ResolverContext>({
  name: "PublishPartnerListPublicationSuccess",
  isTypeOf: (data) => data.id,
  fields: () => ({
    partnerListPublication: {
      type: PartnerListPublicationType,
      resolve: (publication) => publication,
    },
  }),
})

const FailureType = new GraphQLObjectType<any, ResolverContext>({
  name: "PublishPartnerListPublicationFailure",
  isTypeOf: (data) => data._type === "GravityMutationError",
  fields: () => ({
    mutationError: {
      type: GravityMutationErrorType,
      resolve: (err) => err,
    },
  }),
})

const ResponseOrErrorType = new GraphQLUnionType({
  name: "PublishPartnerListPublicationResponseOrError",
  types: [SuccessType, FailureType],
})

export const publishPartnerListPublicationMutation = mutationWithClientMutationId<
  PublishPartnerListPublicationMutationInputProps,
  any,
  ResolverContext
>({
  name: "PublishPartnerListPublicationMutation",
  description:
    "Publishes (or updates and republishes) a private viewing room for a partner list.",
  inputFields: {
    partnerListID: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The ID of the partner list to publish as a viewing room.",
    },
    publicationID: {
      type: GraphQLString,
      description:
        "The room to update and republish. Omit it to publish the list's first room, creating it if the list has none. Use createPartnerListPublication to add another room.",
    },
    ...partnerListPublicationInputFields,
  },
  outputFields: {
    partnerListPublicationOrError: {
      type: ResponseOrErrorType,
      description:
        "On success: the published partner list publication. On error: the error that occurred.",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async (
    { partnerListID, publicationID, ...input },
    {
      publishPartnerListPublicationLoader,
      updatePartnerListPublicationByIDLoader,
    }
  ) => {
    const gravityArgs = buildPartnerListPublicationGravityArgs(input)

    // With a publicationID this updates that room; without one it publishes the
    // list's first room, as before lists could have several.
    const save = publicationID
      ? updatePartnerListPublicationByIDLoader &&
        (() =>
          updatePartnerListPublicationByIDLoader(
            { partnerListID, publicationID },
            gravityArgs
          ))
      : publishPartnerListPublicationLoader &&
        (() => publishPartnerListPublicationLoader(partnerListID, gravityArgs))

    if (!save) {
      return new Error("You need to be signed in to perform this action")
    }

    try {
      return await save()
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
