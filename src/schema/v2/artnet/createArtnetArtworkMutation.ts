import {
  GraphQLBoolean,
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
import { snakeCaseKeys } from "lib/helpers"
import { omitBy, isUndefined } from "lodash"
import { ResolverContext } from "types/graphql"
import { ArtnetArtworkType } from "./artnetArtwork"
import { ArtnetPushSkippedField } from "./artnetPushSkip"

interface CreateArtnetArtworkMutationInputProps {
  artworkID: string
  published?: boolean
  excludeFromAllArtworks?: boolean
  priceDisplay?: string
  artnetArtistID?: string
}

const SuccessType = new GraphQLObjectType<any, ResolverContext>({
  name: "CreateArtnetArtworkSuccess",
  isTypeOf: (data) => data._type !== "GravityMutationError",
  fields: () => ({
    artnetArtwork: {
      type: ArtnetArtworkType,
      resolve: (artnetArtwork) => artnetArtwork,
    },
    skipped: ArtnetPushSkippedField,
  }),
})

const FailureType = new GraphQLObjectType<any, ResolverContext>({
  name: "CreateArtnetArtworkFailure",
  isTypeOf: (data) => data._type === "GravityMutationError",
  fields: () => ({
    mutationError: {
      type: GravityMutationErrorType,
      resolve: (err) => err,
    },
  }),
})

const ResponseOrErrorType = new GraphQLUnionType({
  name: "CreateArtnetArtworkResponseOrError",
  types: [SuccessType, FailureType],
})

export const createArtnetArtworkMutation = mutationWithClientMutationId<
  CreateArtnetArtworkMutationInputProps,
  any,
  ResolverContext
>({
  name: "CreateArtnetArtworkMutation",
  description:
    "Creates an ArtnetArtwork from an existing artwork and its catalog artwork, and pushes the create to Artnet. Gravity resolves the Artnet creator itself: the artist, or the collaboration when the artwork has several artists or a duo or group artist. When Artnet isn't confident of one, the artwork is created unattributed and unpublished, and the `artist` entry in `skipped` carries the candidates to choose from; send the choice as `artnetArtistID`. Requires the `X-Artnet-Token` and `X-Artnet-User-Id` headers.",
  inputFields: {
    artworkID: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The ID of the artwork to distribute to Artnet.",
    },
    published: {
      type: GraphQLBoolean,
      description: "Whether Artnet should publish the artwork once created.",
    },
    excludeFromAllArtworks: {
      type: GraphQLBoolean,
      description:
        "Artnet's Exclude Artwork? setting: true keeps the artwork off the artists and artworks tabs of the member site. Omit for the default (not excluded).",
    },
    priceDisplay: {
      type: GraphQLString,
      description:
        "Whether Artnet shows the price: `exact` or `hidden`. Applies to the artwork and all its editions, and only a work for sale can show a price. Omit for hidden, which Artnet receives as Price on Request.",
    },
    artnetArtistID: {
      type: GraphQLString,
      description:
        "The Artnet creator a user chose from an unsure artist's `candidates`, by its `artnetID`. Pushed as the artwork's artist instead of Gravity resolving the artwork's artists.",
    },
  },
  outputFields: {
    artnetArtworkOrError: {
      type: ResponseOrErrorType,
      description:
        "On success: the created ArtnetArtwork. On error: the error that occurred.",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async (
    {
      artworkID,
      published,
      excludeFromAllArtworks,
      priceDisplay,
      artnetArtistID,
    },
    { createArtnetArtworkLoader }
  ) => {
    if (!createArtnetArtworkLoader) {
      throw new Error("You need to be signed in to perform this action")
    }

    try {
      return await createArtnetArtworkLoader(
        snakeCaseKeys(
          omitBy(
            {
              artworkID,
              published,
              excludeFromAllArtworks,
              priceDisplay,
              artnetArtistID,
            },
            isUndefined
          )
        )
      )
    } catch (error) {
      const formatted = formatGravityError(error)
      if (formatted) {
        return { ...formatted, _type: "GravityMutationError" }
      }
      throw error
    }
  },
})
