import {
  GraphQLEnumType,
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
import { GraphQLLong } from "lib/customTypes/GraphQLLong"
import { ArtnetEditionSetType } from "./artnetEditionSet"

interface UpdateArtnetEditionSetMutationInputProps {
  id: string
  priceMinor?: number | null
  priceCurrency?: string | null
  availability?: string
  priceDisplay?: string
  saleStatus?: string
}

const ArtnetSaleStatusType = new GraphQLEnumType({
  name: "ArtnetSaleStatus",
  description:
    "Artnet's own sale-status vocabulary for an edition. Setting one of the statuses no Gravity availability maps to (Not Available, Price on Request, Contact Gallery) is only possible here.",
  values: {
    FOR_SALE: { value: "For Sale" },
    RESERVED: { value: "Reserved" },
    NOT_AVAILABLE: { value: "Not Available" },
    NOT_FOR_SALE: { value: "Not for Sale" },
    SOLD: { value: "Sold" },
    PRICE_ON_REQUEST: { value: "Price on Request" },
    CONTACT_GALLERY: { value: "Contact Gallery" },
  },
})

const SuccessType = new GraphQLObjectType<any, ResolverContext>({
  name: "UpdateArtnetEditionSetSuccess",
  isTypeOf: (data) => data._type !== "GravityMutationError",
  fields: () => ({
    artnetEditionSet: {
      type: ArtnetEditionSetType,
      resolve: (artnetEditionSet) => artnetEditionSet,
    },
  }),
})

const FailureType = new GraphQLObjectType<any, ResolverContext>({
  name: "UpdateArtnetEditionSetFailure",
  isTypeOf: (data) => data._type === "GravityMutationError",
  fields: () => ({
    mutationError: {
      type: GravityMutationErrorType,
      resolve: (err) => err,
    },
  }),
})

const ResponseOrErrorType = new GraphQLUnionType({
  name: "UpdateArtnetEditionSetResponseOrError",
  types: [SuccessType, FailureType],
})

export const updateArtnetEditionSetMutation = mutationWithClientMutationId<
  UpdateArtnetEditionSetMutationInputProps,
  any,
  ResolverContext
>({
  name: "UpdateArtnetEditionSetMutation",
  description:
    "Sets an Artnet edition's own price, availability or price display and pushes the artwork's whole edition set to Artnet, since Artnet replaces the set rather than patching one edition of it. At least one of `priceMinor`, `priceCurrency`, `availability`, `priceDisplay` or `saleStatus` is required. Requires the `X-Artnet-Token` and `X-Artnet-User-Id` headers.",
  inputFields: {
    id: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The ID of the ArtnetEditionSet.",
    },
    priceMinor: {
      type: GraphQLLong,
      description:
        "Floor of this edition's price on Artnet, in minor units. A price and its currency travel together: pass both to set one, and both as null to hand the field back, after which the edition takes the inventory row's price again. Omit to leave it unchanged.",
    },
    priceCurrency: {
      type: GraphQLString,
      description:
        "ISO currency for this edition's price, stored as Artnet's own code (CNY becomes RMB).",
    },
    availability: {
      type: GraphQLString,
      description:
        "Gravity availability (e.g. `for sale`, `sold`), normalized to an Artnet sale status. Anything but for sale hides the price.",
    },
    priceDisplay: {
      type: GraphQLString,
      description:
        "Whether Artnet shows this edition's price: `exact` or `hidden`. Hidden is sent as Price on Request, and only an edition for sale can show a price.",
    },
    // TODO: remove saleStatus, and the ArtnetSaleStatus enum, once Volt sends availability and priceDisplay.
    saleStatus: {
      type: ArtnetSaleStatusType,
      description: "Artnet's own sale status for this edition.",
      deprecationReason: "Use `availability` and `priceDisplay`.",
    },
  },
  outputFields: {
    artnetEditionSetOrError: {
      type: ResponseOrErrorType,
      description:
        "On success: the updated ArtnetEditionSet. On error: the error that occurred.",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async (
    { id, priceMinor, priceCurrency, availability, priceDisplay, saleStatus },
    { updateArtnetEditionSetLoader }
  ) => {
    if (!updateArtnetEditionSetLoader) {
      throw new Error("You need to be signed in to perform this action")
    }

    try {
      const gravityParams = snakeCaseKeys(
        omitBy(
          { priceMinor, priceCurrency, availability, priceDisplay, saleStatus },
          isUndefined
        )
      )

      return await updateArtnetEditionSetLoader(id, gravityParams)
    } catch (error) {
      const formatted = formatGravityError(error)
      if (formatted) {
        return { ...formatted, _type: "GravityMutationError" }
      }
      throw error
    }
  },
})
