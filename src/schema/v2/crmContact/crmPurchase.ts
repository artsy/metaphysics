import {
  GraphQLEnumType,
  GraphQLFieldConfig,
  GraphQLFloat,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql"
import { groupBy, isNil, omitBy, uniq } from "lodash"
import { pageable } from "relay-cursor-paging"
import { isFieldRequested } from "lib/isFieldRequested"
import { error } from "lib/loggers"
import {
  connectionWithCursorInfo,
  paginationResolver,
} from "schema/v2/fields/pagination"
import { convertConnectionArgsToGravityArgs } from "lib/helpers"
import { ResolverContext } from "types/graphql"
import { InternalIDFields } from "../object_identification"
import { date } from "../fields/date"
import { ArtworkType } from "../artwork"

export const CRMPurchaseSortEnum = new GraphQLEnumType({
  name: "CRMPurchaseSort",
  values: {
    SOLD_ON_ASC: { value: "sold_on" },
    SOLD_ON_DESC: { value: "-sold_on" },
  },
})

export const CRMPurchaseSourceEnum = new GraphQLEnumType({
  name: "CRMPurchaseSource",
  description: "Where a purchase came from",
  values: {
    IMPORT: { value: "import" },
    MANUAL: { value: "manual" },
    ORDER: { value: "order" },
  },
})

// Gravity limits the partner artworks list to pages of 50
const ARTWORKS_PAGE_SIZE = 50

// Loads the artworks of a page of purchases with one call per partner and 50
// artworks, and stashes each on its purchase as `_artwork`. Deleted artworks
// are left out, and a failed call leaves them unset.
const attachArtworks = async (
  purchases: any[],
  {
    partnerArtworksAllLoader,
  }: Pick<ResolverContext, "partnerArtworksAllLoader">
) => {
  if (!partnerArtworksAllLoader) return

  await Promise.all(
    Object.entries(groupBy(purchases, "partner_id")).map(
      async ([partnerID, partnerPurchases]) => {
        const ids = uniq(partnerPurchases.map((p) => p.artwork_id)).filter(
          Boolean
        )
        const byID = new Map<string, any>()

        try {
          for (let i = 0; i < ids.length; i += ARTWORKS_PAGE_SIZE) {
            const pageIDs = ids.slice(i, i + ARTWORKS_PAGE_SIZE)
            const { body } = await partnerArtworksAllLoader(partnerID, {
              artwork_id: pageIDs,
              include_non_artsy_listed: true,
              size: pageIDs.length,
            })
            body.forEach((artwork) => byID.set(artwork._id, artwork))
          }
        } catch (err) {
          // The purchases are still useful without their artworks
          error("Could not load the artworks of CRM purchases", err)
        }

        partnerPurchases.forEach((purchase) => {
          purchase._artwork = byID.get(purchase.artwork_id) ?? null
        })
      }
    )
  )
}

export const CRMPurchaseType = new GraphQLObjectType<any, ResolverContext>({
  name: "CRMPurchase",
  description:
    "A sale of an artwork to a CRM contact, logged by the gallery. Logging one does not change the artwork’s availability.",
  fields: () => ({
    ...InternalIDFields,
    artwork: {
      type: ArtworkType,
      description: "Null if the artwork was deleted",
      // The connection loads a whole page at once; this covers a purchase
      // returned on its own, such as from a mutation.
      resolve: async (purchase, _args, { partnerArtworksAllLoader }) => {
        if (purchase._artwork === undefined) {
          await attachArtworks([purchase], { partnerArtworksAllLoader })
        }

        return purchase._artwork ?? null
      },
    },
    artworkID: {
      type: new GraphQLNonNull(GraphQLString),
      resolve: ({ artwork_id }) => artwork_id,
    },
    createdAt: date(),
    crmContactID: {
      type: new GraphQLNonNull(GraphQLString),
      resolve: ({ crm_contact_id }) => crm_contact_id,
    },
    currency: {
      type: new GraphQLNonNull(GraphQLString),
      description: "ISO 4217 currency code the work sold in, e.g. USD",
    },
    editionSetID: {
      type: GraphQLString,
      description: "The edition of the artwork that was bought, if any",
      resolve: ({ edition_set_id }) => edition_set_id,
    },
    listPriceMinor: {
      type: GraphQLFloat,
      description: "List price in minor units (e.g. cents) of `currency`",
      resolve: ({ list_price_minor }) => list_price_minor,
    },
    notes: { type: GraphQLString },
    partnerID: {
      type: new GraphQLNonNull(GraphQLString),
      resolve: ({ partner_id }) => partner_id,
    },
    salePriceMinor: {
      type: new GraphQLNonNull(GraphQLFloat),
      description: "Sale price in minor units (e.g. cents) of `currency`",
      resolve: ({ sale_price_minor }) => sale_price_minor,
    },
    soldBy: {
      type: GraphQLString,
      description: "The internal ID of the partner user who made the sale",
      resolve: ({ sold_by_user_id }) => sold_by_user_id,
    },
    soldOn: {
      type: new GraphQLNonNull(GraphQLString),
      description: "Date of the sale, as YYYY-MM-DD",
      resolve: ({ sold_on }) => sold_on,
    },
    source: { type: CRMPurchaseSourceEnum },
    sourceID: {
      type: GraphQLString,
      description:
        "Identifies the purchase in its source, e.g. an order ID. Null for manual purchases.",
      resolve: ({ source_id }) => source_id,
    },
    updatedAt: date(),
    voidedAt: {
      ...date(),
      description: "When the purchase was voided. Null if it counts.",
    },
  }),
})

export const CRMPurchaseConnectionType = connectionWithCursorInfo({
  name: "CRMPurchase",
  nodeType: CRMPurchaseType,
}).connectionType

export const crmPurchase: GraphQLFieldConfig<any, ResolverContext> = {
  type: CRMPurchaseType,
  description: "A purchase logged for a CRM contact",
  args: {
    id: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The internal ID of the purchase",
    },
  },
  resolve: async (_root, { id }, { crmPurchaseLoader }) => {
    if (!crmPurchaseLoader) return null
    return crmPurchaseLoader(id)
  },
}

export const crmPurchasesConnection: GraphQLFieldConfig<
  any,
  ResolverContext
> = {
  type: CRMPurchaseConnectionType,
  description: "A connection of the purchases of a CRM contact",
  args: pageable({
    artworkID: {
      type: GraphQLString,
      description: "Only purchases of this artwork",
    },
    crmContactID: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The internal ID of the CRM contact",
    },
    sort: {
      type: CRMPurchaseSortEnum,
      description: "Defaults to SOLD_ON_DESC (newest first)",
    },
  }),
  // The artworks of the page are loaded in one go, so no per-node loader
  // calls are needed.
  resolve: async (
    _root,
    args,
    { crmPurchasesLoader, partnerArtworksAllLoader },
    resolveInfo
  ) => {
    if (!crmPurchasesLoader) return null

    const { page, size, offset } = convertConnectionArgsToGravityArgs(args)

    // Gravity rejects empty params, so leave out optional ones that are unset or null
    const { body, headers } = await crmPurchasesLoader(
      omitBy(
        {
          artwork_id: args.artworkID,
          crm_contact_id: args.crmContactID,
          sort: args.sort,
          total_count: true,
          size,
          offset,
        },
        isNil
      )
    )

    const totalCount = parseInt(headers["x-total-count"] || "0", 10)

    if (isFieldRequested("edges.node.artwork", resolveInfo)) {
      await attachArtworks(body, { partnerArtworksAllLoader })
    }

    return paginationResolver({ totalCount, offset, page, size, body, args })
  },
}
