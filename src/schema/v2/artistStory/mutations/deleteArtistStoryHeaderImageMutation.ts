import { GraphQLNonNull, GraphQLString } from "graphql"
import { mutationWithClientMutationId } from "graphql-relay"
import { formatGravityError } from "lib/gravityErrorHandler"
import { ResolverContext } from "types/graphql"
import { canEditArtistStories } from "./assertCanEditArtistStories"
import { ArtistStoryMutationResponseOrErrorType } from "./artistStoryMutationResponseOrError"

interface InputProps {
  clientMutationId?: string
  id: string
}

export const deleteArtistStoryHeaderImageMutation = mutationWithClientMutationId<
  InputProps,
  any,
  ResolverContext
>({
  name: "deleteArtistStoryHeaderImage",
  inputFields: {
    id: {
      type: new GraphQLNonNull(GraphQLString),
    },
  },
  outputFields: {
    artistStoryOrError: {
      type: ArtistStoryMutationResponseOrErrorType,
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async (
    { id },
    { deleteArtistStoryHeaderImageLoader, userID }
  ) => {
    if (!deleteArtistStoryHeaderImageLoader) {
      throw new Error("You need to be signed in to perform this action")
    }

    canEditArtistStories(userID)

    try {
      return await deleteArtistStoryHeaderImageLoader(id, {})
    } catch (error) {
      const formattedErr = formatGravityError(error)

      if (formattedErr) {
        return { ...formattedErr, _type: "GravityMutationError" }
      } else {
        throw error
      }
    }
  },
})
