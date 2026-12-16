import {
  GraphQLError,
  GraphQLFieldConfig,
  GraphQLFieldConfigArgumentMap,
  GraphQLID,
  GraphQLInputObjectType,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLResolveInfo,
  GraphQLString,
  isNamedType,
} from "graphql"
import { ResolverContext } from "types/graphql"
import {
  CommerceOrderConnectionFilterEnumType,
  CommerceOrderConnectionSortEnumType,
  CommerceOrderModeEnumType,
  CommerceOrderParticipantEnumType,
  CommerceOrderStateEnumType,
} from "./enums"
import { commerceConnectionArgs } from "./fields"
import * as mutationTypes from "./mutations"
import {
  CommerceBuyerActivityType,
  CommerceOrderConnectionWithTotalCountType,
  CommerceOrderType,
} from "./order"
import {
  buyerActivityFromRest,
  canServeBuyerActivityFromRest,
  canServeOrderConnectionFromRest,
  myOrdersFromRest,
  orderByIdFromRest,
  orderConnectionFromRest,
  rootBuyerActivityFromRest,
  sellerOrdersFromRest,
} from "./restReads"
import { canServeMutationFromRest, mutationFromRest } from "./restWrites"

/**
 * The `Commerce*` root fields and the fields they add to MP types, all served
 * from Exchange REST.
 */

type CommerceField = GraphQLFieldConfig<any, ResolverContext>

/**
 * Thrown when Exchange REST can't serve a request: missing auth, arguments or
 * fields REST doesn't support.
 */
const notServedFromRest = (fieldName: string) =>
  new GraphQLError(
    `[metaphysics @ commerce] ${fieldName} couldn't be served from Exchange REST`
  )

const servedFromRest = <T>(fieldName: string, result: T | undefined) => {
  if (!result) throw notServedFromRest(fieldName)
  return result
}

const statesArg = {
  type: new GraphQLList(new GraphQLNonNull(CommerceOrderStateEnumType)),
}

// The fields MP added to its own types declared these without descriptions
const undescribedConnectionArgs: GraphQLFieldConfigArgumentMap = {
  after: { type: GraphQLString },
  before: { type: GraphQLString },
  first: { type: GraphQLInt },
  last: { type: GraphQLInt },
}

const myOrdersArgs = (connectionArgs: GraphQLFieldConfigArgumentMap) => ({
  ...connectionArgs,
  mode: { type: CommerceOrderModeEnumType },
  sellerId: { type: GraphQLString },
  sort: { type: CommerceOrderConnectionSortEnumType },
  states: statesArg,
})

const ordersArgs = (connectionArgs: GraphQLFieldConfigArgumentMap) => ({
  ...myOrdersArgs(connectionArgs),
  buyerId: { type: GraphQLString },
  buyerType: { type: GraphQLString },
  impulseConversationId: { type: GraphQLString },
  sellerType: { type: GraphQLString },
  state: { type: CommerceOrderStateEnumType },
})

const sellerOrders = (fieldName: string): CommerceField => ({
  type: CommerceOrderConnectionWithTotalCountType,
  resolve: async (_source, args, context, info) =>
    servedFromRest(fieldName, await sellerOrdersFromRest(args, context, info)),
})

export const commerceQueryFields: Record<string, CommerceField> = {
  commerceBuyerActivity: {
    type: CommerceBuyerActivityType,
    description: "Buyer Activity Data for Collector Resume",
    args: {
      buyerId: { type: new GraphQLNonNull(GraphQLString) },
      sellerId: { type: GraphQLString },
    },
    resolve: async (_source, args, context) =>
      servedFromRest(
        "commerceBuyerActivity",
        await rootBuyerActivityFromRest(args, context)
      ),
  },
  commerceMyOrders: {
    type: CommerceOrderConnectionWithTotalCountType,
    description: "Return my orders",
    args: {
      ...myOrdersArgs(commerceConnectionArgs),
      filters: {
        type: new GraphQLList(
          new GraphQLNonNull(CommerceOrderConnectionFilterEnumType)
        ),
        defaultValue: [],
      },
    },
    resolve: async (_source, args, context, info) =>
      servedFromRest(
        "commerceMyOrders",
        await myOrdersFromRest(args, context, info)
      ),
  },
  commerceOrder: {
    type: CommerceOrderType,
    description: "Find an order by ID",
    args: {
      code: { type: GraphQLString },
      id: { type: GraphQLID },
    },
    resolve: async (_source, args, context, info) =>
      servedFromRest(
        "commerceOrder",
        await orderByIdFromRest(args, context, info)
      ),
  },
  commerceOrders: {
    ...sellerOrders("commerceOrders"),
    description: "Find list of orders",
    args: ordersArgs(commerceConnectionArgs),
  },
}

export const ViewerCommerceOrders: CommerceField = {
  ...sellerOrders("Viewer.commerceOrders"),
  args: ordersArgs(undescribedConnectionArgs),
}

export const MeOrders: CommerceField = {
  type: CommerceOrderConnectionWithTotalCountType,
  args: myOrdersArgs(undescribedConnectionArgs),
  resolve: async (_source, args, context, info) =>
    servedFromRest("Me.orders", await myOrdersFromRest(args, context, info)),
}

export const ConversationOrderConnection: CommerceField = {
  type: CommerceOrderConnectionWithTotalCountType,
  args: {
    ...undescribedConnectionArgs,
    participantType: { type: CommerceOrderParticipantEnumType },
    sellerId: { type: GraphQLID },
    state: { type: CommerceOrderStateEnumType },
    states: statesArg,
  },
  resolve: async (
    { id: conversationId },
    { sellerId, ...args },
    context,
    info
  ) => {
    if (canServeOrderConnectionFromRest({ sellerId, ...args }, context, info)) {
      return orderConnectionFromRest({
        args,
        context,
        info,
        params: { impulse_conversation_id: conversationId },
      })
    }

    if (sellerId) {
      const fromRest = await sellerOrdersFromRest(
        { ...args, impulseConversationId: conversationId, sellerId },
        context,
        info
      )
      if (fromRest) return fromRest
    }

    throw notServedFromRest("Conversation.orderConnection")
  },
}

export const CollectorResumeBuyerActivity: CommerceField = {
  type: CommerceBuyerActivityType,
  resolve: async (resume, _args, context) => {
    const nonBnmoPurchases =
      (resume.purchases?.auction || 0) +
      (resume.purchases?.["private sale"] || 0)

    try {
      if (!canServeBuyerActivityFromRest(resume, context)) {
        throw notServedFromRest("CollectorResume.buyerActivity")
      }
      const { totalPurchases } = await buyerActivityFromRest(resume, context)
      return { totalPurchases: totalPurchases + nonBnmoPurchases }
    } catch (error) {
      console.error(
        "[schema/v2/conversation/collectorResume/totalPurchases] Error:",
        error
      )
      return { totalPurchases: 0 }
    }
  },
}

const mutationTypesByName = Object.fromEntries(
  Object.values(mutationTypes)
    .filter(isNamedType)
    .map((type) => [type.name, type])
)

const mutationType = (name: string) => mutationTypesByName[`Commerce${name}`]

const serveMutation = (
  fieldName: string,
  input,
  context: ResolverContext,
  info: GraphQLResolveInfo
) => {
  if (!canServeMutationFromRest(fieldName, context, info, input)) {
    throw notServedFromRest(fieldName)
  }
  return mutationFromRest(fieldName, input, context)
}

const commerceMutation = (
  fieldName: string,
  typeName: string,
  description?: string
): CommerceField => ({
  type: mutationType(`${typeName}Payload`) as GraphQLObjectType,
  description,
  args: {
    input: {
      type: new GraphQLNonNull(
        mutationType(`${typeName}Input`) as GraphQLInputObjectType
      ),
      description: description && `Parameters for ${typeName}`,
    },
  },
  resolve: (_source, { input }, context, info) =>
    serveMutation(fieldName, input, context, info),
})

/**
 * Creates the order, then links it to the Impulse conversation, which must
 * exist.
 */
const inquiryOrderMutation = (
  fieldName: string,
  typeName: string,
  created: "offer" | "order"
): CommerceField => ({
  ...commerceMutation(fieldName, typeName),
  resolve: async (_source, { input }, context, info) => {
    const {
      conversationLoader,
      conversationCreateConversationOrderLoader,
    } = context
    const { impulseConversationId } = input

    try {
      await conversationLoader(impulseConversationId)
    } catch (error) {
      throw new GraphQLError("[metaphysics @ commerce] Conversation not found")
    }

    const result = await serveMutation(fieldName, input, context, info)
    const order = result.orderOrError.order
    if (!order) return result

    try {
      await conversationCreateConversationOrderLoader!({
        conversation_id: impulseConversationId,
        exchange_order_id: order.internalID,
      })
    } catch (error) {
      throw new GraphQLError(
        `[metaphysics @ commerce] Impulse: request to associate ${created} with conversation failed`
      )
    }

    return result
  },
})

export const commerceMutationFields: Record<string, CommerceField> = {
  commerceApproveOrder: commerceMutation(
    "commerceApproveOrder",
    "ApproveOrder",
    "Approves an order. Different procedures will be done depending on the payment method.\nIn general, approving an order will: commit a tax transaction; capture a hold or charge the payment; book the shippment.\nIf the payment method is asychronous, a pre-approval operation will be done instead."
  ),
  commerceBuyerAcceptOffer: commerceMutation(
    "commerceBuyerAcceptOffer",
    "BuyerAcceptOffer",
    "Allows the buyer to accept a seller's offer.\nOnce the offer is accepted, the order will be effectively approved."
  ),
  commerceBuyerCounterOffer: commerceMutation(
    "commerceBuyerCounterOffer",
    "BuyerCounterOffer",
    "Creates a pending counter offer on an order."
  ),
  commerceBuyerRejectOffer: commerceMutation(
    "commerceBuyerRejectOffer",
    "BuyerRejectOffer",
    "Allows the buyer to reject a seller's offer.\nOnce the offer is rejected, the order will be effectively cancelled."
  ),
  commerceConfirmPickup: commerceMutation(
    "commerceConfirmPickup",
    "ConfirmPickup",
    "Confirms the pickup of an order"
  ),
  commerceCreateOfferOrderWithArtwork: commerceMutation(
    "commerceCreateOfferOrderWithArtwork",
    "CreateOfferOrderWithArtwork",
    "Creates an offer Order with artwork_page as source."
  ),
  commerceCreateOrderWithArtwork: commerceMutation(
    "commerceCreateOrderWithArtwork",
    "CreateOrderWithArtwork",
    "Creates a buy Order with artwork_page as source."
  ),
  commerceCreatePartnerOfferOrder: commerceMutation(
    "commerceCreatePartnerOfferOrder",
    "CreatePartnerOfferOrder",
    "Creates a buy Order with partner_offer as source."
  ),
  commerceFixFailedPayment: commerceMutation(
    "commerceFixFailedPayment",
    "FixFailedPayment",
    "Fixes a failed payment. Essentially, it will update the credit card on the order and attempt to approve it again."
  ),
  commerceFulfillAtOnce: commerceMutation(
    "commerceFulfillAtOnce",
    "FulfillAtOnce",
    "Fulfill an order with one Fulfillment, it sets this fulfillment to each line item in order"
  ),
  commerceSellerAcceptOffer: commerceMutation(
    "commerceSellerAcceptOffer",
    "SellerAcceptOffer",
    "Accepts a buyer offer on an order from the seller perspective. This will essentially approve the order."
  ),
  commerceSellerAcceptProvisionalOffer: commerceMutation(
    "commerceSellerAcceptProvisionalOffer",
    "SellerAcceptProvisionalOffer",
    "Seller accepts a provisional offer from buyer.\nIt submits a counter offer back to the buyer to review, with final totals defined such as tax, shipping, etc."
  ),
  commerceSellerCounterOffer: commerceMutation(
    "commerceSellerCounterOffer",
    "SellerCounterOffer",
    "Creates a seller counter offer."
  ),
  commerceSellerRejectOffer: commerceMutation(
    "commerceSellerRejectOffer",
    "SellerRejectOffer",
    "Rejects a buyer offer on an order. This will essentially cancel the order."
  ),
  commerceSubmitPendingOffer: commerceMutation(
    "commerceSubmitPendingOffer",
    "SubmitPendingOffer",
    "Submits a pending offer."
  ),
  createInquiryOfferOrder: inquiryOrderMutation(
    "createInquiryOfferOrder",
    "CreateInquiryOfferOrderWithArtwork",
    "offer"
  ),
  createInquiryOrder: inquiryOrderMutation(
    "createInquiryOrder",
    "CreateInquiryOrderWithArtwork",
    "order"
  ),
}
