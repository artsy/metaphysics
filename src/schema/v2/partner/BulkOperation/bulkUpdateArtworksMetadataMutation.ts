import {
  GraphQLBoolean,
  GraphQLEnumType,
  GraphQLFloat,
  GraphQLInputObjectType,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
  GraphQLUnionType,
} from "graphql"
import { mutationWithClientMutationId } from "graphql-relay"
import {
  GravityMutationErrorType,
  formatGravityError,
} from "lib/gravityErrorHandler"
import {
  ArtworkSignatureTypeEnum,
  transformSignatureFieldsToGravityFields,
} from "schema/v2/artwork/artworkSignatureTypes"
import { Availability } from "schema/v2/types/availability"
import { ResolverContext } from "types/graphql"
import { BulkUpdateSourceEnum } from "../BulkUpdateSourceEnum"
import { BulkArtworkFilterInput } from "./shared"

interface Input {
  id: string
  source: string
  updateCatalog?: boolean
  metadata?: {
    editionSetsCount?: number
    artistIds?: string[]
    artsyListing?: boolean
    artsyShippingDomestic?: boolean
    artsyShippingInternational?: boolean
    attributionClass?: string
    availability?: string
    category?: string
    dates?: number[]
    hasCertificateOfAuthenticity?: boolean
    coaByGallery?: boolean
    coaByAuthenticatingBody?: boolean
    conditionDescription?: string
    depth?: string
    diameter?: string
    displayPriceRange?: boolean
    domesticShippingFeeCents?: number
    ecommerce: boolean
    exactPrice?: boolean
    exhibitionHistory?: string
    height?: string
    imageRights?: string
    internationalShippingFeeCents?: number
    literature?: string
    locationId?: string
    medium?: string
    metric?: string
    offer: boolean
    pickupAvailable?: boolean
    priceAdjustment?: number
    priceAdjustmentAmount?: number
    priceCurrency?: string
    priceHidden?: boolean
    priceListed?: number
    priceMinor?: number
    priceRounding?: string
    privateNotes?: string
    provenance?: string
    published?: boolean
    resetPublishedAt?: boolean
    signature?: string
    signatureTypes?: string[]
    title?: string
    width?: string
  }
  filters?: {
    artistId?: string
    availability?: string
    artworkIds?: string[]
    locationId?: string
    partnerArtistId?: string
    partnerListId?: string
    published?: boolean
  }
}

const BulkUpdatePriceRoundingEnum = new GraphQLEnumType({
  name: "BulkUpdatePriceRoundingEnum",
  description:
    "Rounding applied to adjusted prices, to the nearest 10 major units",
  values: {
    UP: { value: "up" },
    DOWN: { value: "down" },
    NONE: { value: "none" },
  },
})

const BulkUpdateArtworksMetadataInput = new GraphQLInputObjectType({
  name: "BulkUpdateArtworksMetadataInput",
  fields: {
    artistIds: {
      type: new GraphQLList(GraphQLString),
      description: "The artist IDs to be assigned",
    },
    artsyListing: {
      type: GraphQLBoolean,
      description: "Whether the artworks are listed on Artsy",
    },
    artsyShippingDomestic: {
      type: GraphQLBoolean,
      description: "Whether Artsy Shipping is enabled for domestic shipments",
    },
    artsyShippingInternational: {
      type: GraphQLBoolean,
      description:
        "Whether Artsy Shipping is enabled for international shipments",
    },
    attributionClass: {
      type: GraphQLString,
      description:
        "The attribution class to be assigned, E.g. unique, open edition, limited edition",
    },
    availability: {
      type: Availability,
      description: "The availaiblity to be assigned",
    },
    category: {
      type: GraphQLString,
      description: "The category (medium type) to be assigned",
    },
    dates: {
      type: new GraphQLList(GraphQLInt),
      description: "Array of dates as numbers to be assigned",
    },
    editionSetsCount: {
      type: GraphQLInt,
      description:
        "Number of additional edition sets to be created for each artwork",
    },
    hasCertificateOfAuthenticity: {
      type: GraphQLBoolean,
      description:
        "Whether a certificate of authenticity is provided for these artworks.",
    },
    coaByGallery: {
      type: GraphQLBoolean,
      description: "If COA is provided by the gallery.",
    },
    coaByAuthenticatingBody: {
      type: GraphQLBoolean,
      description: "If COA is provided by a third-party authenticating body.",
    },
    conditionDescription: {
      type: GraphQLString,
      description: "The artwork condition to be assigned",
    },
    depth: {
      type: GraphQLString,
      description: "Depth of the artwork",
    },
    diameter: {
      type: GraphQLString,
      description: "Diameter of the artwork",
    },
    displayPriceRange: {
      type: GraphQLBoolean,
      description: "Set artwork price visibility to price range",
    },
    domesticShippingFeeCents: {
      type: GraphQLInt,
      description:
        "Flat fee for domestic shipping. It must be entered in cents.",
    },
    ecommerce: {
      type: GraphQLBoolean,
      description: "Whether the artworks must be listed as Purchase",
    },
    exactPrice: {
      type: GraphQLBoolean,
      description: "Set artwork price visibility to exact price",
    },
    exhibitionHistory: {
      type: GraphQLString,
      description: "The exhibition history to be assigned",
    },
    height: {
      type: GraphQLString,
      description: "Height of the artwork",
    },
    imageRights: {
      type: GraphQLString,
      description: "The image rights to be assigned",
    },
    internationalShippingFeeCents: {
      type: GraphQLInt,
      description:
        "Flat fee for international shipping. It must be entered in cents.",
    },
    literature: {
      type: GraphQLString,
      description: "The literature to be assigned",
    },
    locationId: {
      type: GraphQLString,
      description: "The partner location ID to assign",
    },
    medium: {
      type: GraphQLString,
      description: "The medium (materials) to be assigned, E.g. Oil on Canvas",
    },
    metric: {
      type: GraphQLString,
      description: "Metric unit for dimensions (in or cm)",
    },
    offer: {
      type: GraphQLBoolean,
      description: "Whether the artworks must be listed as Make Offer",
    },
    pickupAvailable: {
      type: GraphQLBoolean,
      description: "Whether pickup is available for the artworks",
    },
    priceAdjustment: {
      type: GraphQLInt,
      description:
        "Adjusts the artworks' prices according to the value passed (percentage).",
    },
    priceAdjustmentAmount: {
      type: GraphQLFloat,
      description:
        "Adjusts the artworks' catalog prices by a signed flat amount in major units (500 = £500). Negative decreases. Requires priceCurrency; only artworks whose catalog price currency matches are changed.",
    },
    priceCurrency: {
      type: GraphQLString,
      description:
        "The currency for the artworks. Required when setting flat shipping fees or priceAdjustmentAmount.",
    },
    priceHidden: {
      type: GraphQLBoolean,
      description: "Set artwork price visibility to price on request",
    },
    priceListed: {
      type: GraphQLFloat,
      description: "The price for the artworks",
    },
    priceMinor: {
      type: GraphQLInt,
      description:
        "The price in minor units, targeting the catalog artwork field",
    },
    priceRounding: {
      type: BulkUpdatePriceRoundingEnum,
      description:
        "Rounds adjusted prices to the nearest 10 major units. Only valid with priceAdjustment or priceAdjustmentAmount.",
    },
    privateNotes: {
      type: GraphQLString,
      description: "Private notes about the artwork",
    },
    provenance: {
      type: GraphQLString,
      description: "The provenance to be assigned",
    },
    published: {
      type: GraphQLBoolean,
      description: "Publish or unpublish artworks",
    },
    resetPublishedAt: {
      type: GraphQLBoolean,
      description:
        "Clears the first-published timestamp so the next publish stamps a fresh one. Only applies to unpublished artworks (including ones unpublished in the same operation); published artworks are skipped. Restricted to partner support users.",
    },
    signature: {
      type: GraphQLString,
      description: "Details about the signature",
    },
    signatureTypes: {
      type: new GraphQLList(ArtworkSignatureTypeEnum),
      description: "Types of signatures on the artwork",
    },
    title: {
      type: GraphQLString,
      description: "The title of the artwork",
    },
    width: {
      type: GraphQLString,
      description: "Width of the artwork",
    },
  },
})

const BulkUpdateArtworksMetadataResponseType = new GraphQLObjectType<
  any,
  ResolverContext
>({
  name: "BulkUpdateArtworksMetadataResponse",
  fields: () => ({
    count: { type: GraphQLInt },
    ids: { type: new GraphQLList(GraphQLString) },
  }),
})

const BulkUpdateArtworksMetadataMutationSuccessType = new GraphQLObjectType<
  any,
  ResolverContext
>({
  name: "BulkUpdateArtworksMetadataMutationSuccess",
  fields: () => ({
    updatedPartnerArtworks: {
      type: BulkUpdateArtworksMetadataResponseType,
    },
    skippedPartnerArtworks: {
      type: BulkUpdateArtworksMetadataResponseType,
    },
  }),
})

const BulkUpdateArtworksMetadataMutationFailureType = new GraphQLObjectType<
  any,
  ResolverContext
>({
  name: "BulkUpdateArtworksMetadataMutationFailure",
  isTypeOf: (data) => {
    return data._type === "GravityMutationError"
  },
  fields: () => ({
    mutationError: {
      type: GravityMutationErrorType,
      resolve: (err) => err,
    },
  }),
})

const BulkUpdateArtworksMetadataMutationType = new GraphQLUnionType({
  name: "BulkUpdateArtworksMetadataMutationType",
  types: [
    BulkUpdateArtworksMetadataMutationSuccessType,
    BulkUpdateArtworksMetadataMutationFailureType,
  ],
  resolveType: (object) => {
    if (object.mutationError || object._type === "GravityMutationError") {
      return BulkUpdateArtworksMetadataMutationFailureType.name
    }
    return BulkUpdateArtworksMetadataMutationSuccessType.name
  },
})

export const bulkUpdateArtworksMetadataMutation = mutationWithClientMutationId<
  Input,
  any,
  ResolverContext
>({
  name: "BulkUpdateArtworksMetadataMutation",
  description: "Update all artworks that belong to the partner",
  inputFields: {
    id: {
      type: new GraphQLNonNull(GraphQLString),
      description: "ID of the partner",
    },
    source: {
      type: BulkUpdateSourceEnum,
      description:
        "Source of the mutation being triggered, E.g. admin, artworks_list",
    },
    updateCatalog: {
      type: GraphQLBoolean,
      description:
        "When true, catalog-eligible fields are routed to CatalogArtwork records instead of Artwork",
    },
    metadata: {
      type: BulkUpdateArtworksMetadataInput,
      description: "Metadata to be updated",
    },
    filters: {
      type: BulkArtworkFilterInput,
      description: "Filter options to apply",
    },
  },
  outputFields: {
    bulkUpdateArtworksMetadataOrError: {
      type: BulkUpdateArtworksMetadataMutationType,
      resolve: (result) => {
        if (result._type === "GravityMutationError") {
          return result
        }
        // In the future it could be helpful to have a list of successfully opted in ids, can add this to gravity at a later date
        return {
          updatedPartnerArtworks: { count: result.success, ids: [] },
          skippedPartnerArtworks: {
            count: result.errors.count,
            ids: result.errors.ids,
          },
        }
      },
    },
  },
  mutateAndGetPayload: async (
    { id, filters, metadata, source, updateCatalog },
    { updatePartnerArtworksMetadataLoader }
  ) => {
    const gravityOptions: any = {
      source,
      update_catalog: updateCatalog,
    }

    if (metadata) {
      gravityOptions.metadata = {
        artist_ids: metadata.artistIds,
        artsy_listing: metadata.artsyListing,
        artsy_shipping_domestic: metadata.artsyShippingDomestic,
        artsy_shipping_international: metadata.artsyShippingInternational,
        attribution_class: metadata.attributionClass,
        availability: metadata.availability,
        category: metadata.category,
        dates: metadata.dates,
        edition_sets_count: metadata.editionSetsCount,
        certificate_of_authenticity: metadata.hasCertificateOfAuthenticity,
        coa_by_gallery: metadata.coaByGallery,
        coa_by_authenticating_body: metadata.coaByAuthenticatingBody,
        condition_description: metadata.conditionDescription,
        depth: metadata.depth,
        diameter: metadata.diameter,
        domestic_shipping_fee_cents: metadata.domesticShippingFeeCents,
        ecommerce: metadata.ecommerce,
        exact_price: metadata.exactPrice,
        exhibition_history: metadata.exhibitionHistory,
        height: metadata.height,
        image_rights: metadata.imageRights,
        international_shipping_fee_cents:
          metadata.internationalShippingFeeCents,
        literature: metadata.literature,
        location_id: metadata.locationId,
        medium: metadata.medium,
        metric: metadata.metric,
        offer: metadata.offer,
        pickup_available: metadata.pickupAvailable,
        display_price_range: metadata.displayPriceRange,
        price_adjustment: metadata.priceAdjustment,
        price_adjustment_amount: metadata.priceAdjustmentAmount,
        price_currency: metadata.priceCurrency,
        price_hidden: metadata.priceHidden,
        price_listed: metadata.priceListed,
        price_minor: metadata.priceMinor,
        price_rounding: metadata.priceRounding,
        private_notes: metadata.privateNotes,
        provenance: metadata.provenance,
        published: metadata.published,
        reset_published_at: metadata.resetPublishedAt,
        signature: metadata.signature,
        ...transformSignatureFieldsToGravityFields(metadata.signatureTypes),
        title: metadata.title,
        width: metadata.width,
      }
    }

    if (filters) {
      gravityOptions.filters = {
        artist_id: filters.artistId,
        availability: filters.availability,
        artwork_ids: filters.artworkIds,
        location_id: filters.locationId,
        partner_artist_id: filters.partnerArtistId,
        partner_list_id: filters.partnerListId,
        published: filters.published,
      }
    }

    if (!updatePartnerArtworksMetadataLoader) {
      throw new Error("You need to be signed in to perform this action")
    }

    try {
      return await updatePartnerArtworksMetadataLoader(id, gravityOptions)
    } catch (error) {
      const formattedErr = formatGravityError(error)
      if (formattedErr) {
        return { ...formattedErr, _type: "GravityMutationError" }
      } else {
        throw new Error(error.message || error.toString())
      }
    }
  },
})
