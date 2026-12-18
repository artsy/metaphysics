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
import { PartnerListType, PartnerListTypeEnum } from "schema/v2/partnerList"

interface DuplicatePartnerListMutationInputProps {
  id: string
  listType: string
  name: string
  startAt?: string
  endAt?: string
  fairID?: string
}

const SuccessType = new GraphQLObjectType<any, ResolverContext>({
  name: "DuplicatePartnerListSuccess",
  isTypeOf: (data) => data.id,
  fields: () => ({
    partnerList: {
      type: PartnerListType,
      resolve: (partnerList) => partnerList,
    },
  }),
})

const FailureType = new GraphQLObjectType<any, ResolverContext>({
  name: "DuplicatePartnerListFailure",
  isTypeOf: (data) => data._type === "GravityMutationError",
  fields: () => ({
    mutationError: {
      type: GravityMutationErrorType,
      resolve: (err) => err,
    },
  }),
})

const ResponseOrErrorType = new GraphQLUnionType({
  name: "DuplicatePartnerListResponseOrError",
  types: [SuccessType, FailureType],
})

export const duplicatePartnerListMutation = mutationWithClientMutationId<
  DuplicatePartnerListMutationInputProps,
  any,
  ResolverContext
>({
  name: "DuplicatePartnerListMutation",
  description:
    "Duplicates a partner list as a show or fair, leaving the original as it was. The copy gets the viewing rooms of the original as unpublished drafts with new links, and its artworks follow shortly, copied in the background. To turn a collection into an event without keeping it, update the list instead.",
  inputFields: {
    id: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The ID of the partner list to duplicate.",
    },
    listType: {
      type: new GraphQLNonNull(PartnerListTypeEnum),
      description: "The type of the copy: SHOW or FAIR.",
    },
    name: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The name of the copy.",
    },
    startAt: {
      type: GraphQLString,
      description: "Start date for the copy.",
    },
    endAt: {
      type: GraphQLString,
      description: "End date for the copy.",
    },
    fairID: {
      type: GraphQLString,
      description: "The ID of the fair, when the copy is a fair.",
    },
  },
  outputFields: {
    partnerListOrError: {
      type: ResponseOrErrorType,
      description:
        "On success: the new partner list. On error: the error that occurred.",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async (
    { id, listType, name, startAt, endAt, fairID },
    { duplicatePartnerListLoader }
  ) => {
    if (!duplicatePartnerListLoader) {
      return new Error("You need to be signed in to perform this action")
    }

    const gravityArgs: Record<string, unknown> = {
      list_type: listType,
      name,
    }

    if (startAt !== undefined) gravityArgs.start_at = startAt
    if (endAt !== undefined) gravityArgs.end_at = endAt
    if (fairID !== undefined) gravityArgs.fair_id = fairID

    try {
      return await duplicatePartnerListLoader(id, gravityArgs)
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
