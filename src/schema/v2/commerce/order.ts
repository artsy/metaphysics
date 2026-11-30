import {
  GraphQLBoolean,
  GraphQLFloat,
  GraphQLID,
  GraphQLInt,
  GraphQLInterfaceType,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
  GraphQLUnionType,
} from "graphql"
import { date } from "schema/v2/fields/date"
import {
  CommerceBuyerOfferActionEnumType,
  CommerceOrderDisplayStateEnumType,
  CommerceOrderModeEnumType,
  CommerceOrderParticipantEnumType,
  CommerceOrderSourceEnumType,
  CommerceOrderStateEnumType,
  CommercePaymentMethodEnumType,
  CommerceTaxTypeEnumType,
} from "./enums"
import {
  buyerDetailsField,
  buyerProfileField,
  commerceAmount,
  conversationField,
  creditCardField,
  isInquiryOrderField,
  paymentMethodDetailsField,
  sellerDetailsField,
} from "./fields"
import { CommerceLineItemConnectionType } from "./lineItem"
import { CommerceOfferConnectionType, CommerceOfferType } from "./offer"

export const CommerceBuyOrderType = new GraphQLObjectType({
  name: "CommerceBuyOrder",
  interfaces: () => [CommerceOrderType],
  fields: () => ({
    artsyCollectsTaxes: {
      type: GraphQLBoolean,
      description:
        "Whether Artsy collects taxes (e.g., sales tax or VAT) on this order.",
    },
    artsyRemitsTaxes: { type: GraphQLBoolean },
    artsyTotal: commerceAmount("artsyTotal"),
    artsyTotalCents: { type: GraphQLInt },
    artworkDetails: { type: GraphQLString },
    availablePaymentMethods: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(CommercePaymentMethodEnumType))
      ),
    },
    bankAccountId: { type: GraphQLString },
    buyer: { type: new GraphQLNonNull(CommerceOrderPartyUnionType) },
    buyerDetails: buyerDetailsField,
    buyerPhoneNumber: { type: GraphQLString },
    buyerPhoneNumberCountryCode: { type: GraphQLString },
    buyerProfile: buyerProfileField,
    buyerTotal: commerceAmount("buyerTotal"),
    buyerTotalCents: { type: GraphQLInt },
    code: { type: new GraphQLNonNull(GraphQLString) },
    commissionFee: commerceAmount("commissionFee"),
    commissionFeeCents: { type: GraphQLInt },
    commissionRate: { type: GraphQLFloat },
    conditionsOfSale: { type: GraphQLString },
    conversation: conversationField,
    createdAt: date(undefined, true),
    creditCard: creditCardField,
    creditCardId: { type: GraphQLString },
    creditCardWalletType: { type: GraphQLString },
    currencyCode: { type: new GraphQLNonNull(GraphQLString) },
    displayCommissionRate: { type: GraphQLString },
    displayState: {
      type: new GraphQLNonNull(CommerceOrderDisplayStateEnumType),
    },
    id: { type: new GraphQLNonNull(GraphQLID) },
    impulseConversationId: { type: GraphQLString },
    internalID: { type: new GraphQLNonNull(GraphQLID) },
    itemsTotal: commerceAmount("itemsTotal"),
    itemsTotalCents: {
      type: GraphQLInt,
      description:
        "Item total in cents, for Offer Orders this field reflects current offer",
    },
    lastApprovedAt: date(),
    lastSubmittedAt: date(),
    lastTransactionFailed: { type: GraphQLBoolean },
    lastTransactionFailureCode: { type: GraphQLString },
    lineItems: {
      type: CommerceLineItemConnectionType,
      args: {
        after: {
          type: GraphQLString,
          description:
            "Returns the elements in the list that come after the specified cursor.",
        },
        before: {
          type: GraphQLString,
          description:
            "Returns the elements in the list that come before the specified cursor.",
        },
        first: {
          type: GraphQLInt,
          description: "Returns the first _n_ elements from the list.",
        },
        last: {
          type: GraphQLInt,
          description: "Returns the last _n_ elements from the list.",
        },
      },
    },
    mode: { type: CommerceOrderModeEnumType },
    orderHistory: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(CommerceOrderEventUnionType))
      ),
    },
    orderUpdateState: { type: GraphQLString },
    paymentMethod: { type: CommercePaymentMethodEnumType },
    paymentMethodDetails: paymentMethodDetailsField,
    paymentSet: { type: new GraphQLNonNull(GraphQLBoolean) },
    requestedFulfillment: { type: CommerceRequestedFulfillmentUnionType },
    requireIdentityVerification: {
      type: new GraphQLNonNull(GraphQLBoolean),
      description:
        "Whether the buyer needs to complete identity verification to make this purchase.",
    },
    seller: { type: new GraphQLNonNull(CommerceOrderPartyUnionType) },
    sellerDetails: sellerDetailsField,
    sellerTotal: commerceAmount("sellerTotal"),
    sellerTotalCents: { type: GraphQLInt },
    shippingRadius: { type: GraphQLString },
    shippingTotal: commerceAmount("shippingTotal"),
    shippingTotalCents: { type: GraphQLInt },
    source: { type: new GraphQLNonNull(CommerceOrderSourceEnumType) },
    state: { type: new GraphQLNonNull(CommerceOrderStateEnumType) },
    stateExpiresAt: date(),
    stateReason: { type: GraphQLString },
    stateUpdatedAt: date(),
    stripeConfirmationToken: { type: GraphQLString },
    taxTotal: commerceAmount("taxTotal"),
    taxTotalCents: { type: GraphQLInt },
    taxTypes: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(CommerceTaxTypeEnumType))
      ),
    },
    totalListPrice: commerceAmount("totalListPrice"),
    totalListPriceCents: { type: new GraphQLNonNull(GraphQLInt) },
    transactionFee: commerceAmount("transactionFee"),
    transactionFeeCents: { type: GraphQLInt },
    updatedAt: date(undefined, true),
  }),
})

export const CommerceBuyerActivityType = new GraphQLObjectType({
  name: "CommerceBuyerActivity",
  description: "Buyer Activity for Collector Profile",
  fields: () => ({
    totalPurchases: { type: new GraphQLNonNull(GraphQLInt) },
  }),
})

export const CommerceEventInterfaceType = new GraphQLInterfaceType({
  name: "CommerceEventInterface",
  resolveType: ({ __typename }) => __typename,
  fields: () => ({
    createdAt: date(undefined, true),
  }),
})

export const CommerceOfferOrderType = new GraphQLObjectType({
  name: "CommerceOfferOrder",
  interfaces: () => [CommerceOrderType],
  fields: () => ({
    artsyCollectsTaxes: {
      type: GraphQLBoolean,
      description:
        "Whether Artsy collects taxes (e.g., sales tax or VAT) on this order.",
    },
    artsyRemitsTaxes: { type: GraphQLBoolean },
    artsyTotal: commerceAmount("artsyTotal"),
    artsyTotalCents: { type: GraphQLInt },
    artworkDetails: { type: GraphQLString },
    availablePaymentMethods: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(CommercePaymentMethodEnumType))
      ),
    },
    awaitingResponseFrom: { type: CommerceOrderParticipantEnumType },
    bankAccountId: { type: GraphQLString },
    buyer: { type: new GraphQLNonNull(CommerceOrderPartyUnionType) },
    buyerAction: {
      type: CommerceBuyerOfferActionEnumType,
      description:
        "Type of action buyer needs to perform in response to the offer",
    },
    buyerDetails: buyerDetailsField,
    buyerPhoneNumber: { type: GraphQLString },
    buyerPhoneNumberCountryCode: { type: GraphQLString },
    buyerProfile: buyerProfileField,
    buyerTotal: commerceAmount("buyerTotal"),
    buyerTotalCents: { type: GraphQLInt },
    code: { type: new GraphQLNonNull(GraphQLString) },
    commissionFee: commerceAmount("commissionFee"),
    commissionFeeCents: { type: GraphQLInt },
    commissionRate: { type: GraphQLFloat },
    conditionsOfSale: { type: GraphQLString },
    conversation: conversationField,
    createdAt: date(undefined, true),
    creditCard: creditCardField,
    creditCardId: { type: GraphQLString },
    creditCardWalletType: { type: GraphQLString },
    currencyCode: { type: new GraphQLNonNull(GraphQLString) },
    displayCommissionRate: { type: GraphQLString },
    displayState: {
      type: new GraphQLNonNull(CommerceOrderDisplayStateEnumType),
    },
    id: { type: new GraphQLNonNull(GraphQLID) },
    impulseConversationId: { type: GraphQLString },
    internalID: { type: new GraphQLNonNull(GraphQLID) },
    isInquiryOrder: isInquiryOrderField,
    itemsTotal: commerceAmount("itemsTotal"),
    itemsTotalCents: {
      type: GraphQLInt,
      description:
        "Item total in cents, for Offer Orders this field reflects current offer",
    },
    lastApprovedAt: date(),
    lastOffer: { type: CommerceOfferType, description: "Last submitted offer" },
    lastSubmittedAt: date(),
    lastTransactionFailed: { type: GraphQLBoolean },
    lastTransactionFailureCode: { type: GraphQLString },
    lineItems: {
      type: CommerceLineItemConnectionType,
      args: {
        after: {
          type: GraphQLString,
          description:
            "Returns the elements in the list that come after the specified cursor.",
        },
        before: {
          type: GraphQLString,
          description:
            "Returns the elements in the list that come before the specified cursor.",
        },
        first: {
          type: GraphQLInt,
          description: "Returns the first _n_ elements from the list.",
        },
        last: {
          type: GraphQLInt,
          description: "Returns the last _n_ elements from the list.",
        },
      },
    },
    mode: { type: CommerceOrderModeEnumType },
    myLastOffer: { type: CommerceOfferType },
    offers: {
      type: CommerceOfferConnectionType,
      args: {
        after: {
          type: GraphQLString,
          description:
            "Returns the elements in the list that come after the specified cursor.",
        },
        before: {
          type: GraphQLString,
          description:
            "Returns the elements in the list that come before the specified cursor.",
        },
        first: {
          type: GraphQLInt,
          description: "Returns the first _n_ elements from the list.",
        },
        fromId: { type: GraphQLString },
        fromType: { type: GraphQLString },
        last: {
          type: GraphQLInt,
          description: "Returns the last _n_ elements from the list.",
        },
      },
    },
    offerTotal: commerceAmount("offerTotal"),
    orderHistory: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(CommerceOrderEventUnionType))
      ),
    },
    orderUpdateState: { type: GraphQLString },
    paymentMethod: { type: CommercePaymentMethodEnumType },
    paymentMethodDetails: paymentMethodDetailsField,
    paymentSet: { type: new GraphQLNonNull(GraphQLBoolean) },
    requestedFulfillment: { type: CommerceRequestedFulfillmentUnionType },
    requireIdentityVerification: {
      type: new GraphQLNonNull(GraphQLBoolean),
      description:
        "Whether the buyer needs to complete identity verification to make this purchase.",
    },
    seller: { type: new GraphQLNonNull(CommerceOrderPartyUnionType) },
    sellerDetails: sellerDetailsField,
    sellerTotal: commerceAmount("sellerTotal"),
    sellerTotalCents: { type: GraphQLInt },
    shippingRadius: { type: GraphQLString },
    shippingTotal: commerceAmount("shippingTotal"),
    shippingTotalCents: { type: GraphQLInt },
    source: { type: new GraphQLNonNull(CommerceOrderSourceEnumType) },
    state: { type: new GraphQLNonNull(CommerceOrderStateEnumType) },
    stateExpiresAt: date(),
    stateReason: { type: GraphQLString },
    stateUpdatedAt: date(),
    stripeConfirmationToken: { type: GraphQLString },
    taxTotal: commerceAmount("taxTotal"),
    taxTotalCents: { type: GraphQLInt },
    taxTypes: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(CommerceTaxTypeEnumType))
      ),
    },
    totalListPrice: commerceAmount("totalListPrice"),
    totalListPriceCents: { type: new GraphQLNonNull(GraphQLInt) },
    transactionFee: commerceAmount("transactionFee"),
    transactionFeeCents: { type: GraphQLInt },
    updatedAt: date(undefined, true),
  }),
})

export const CommerceOfferSubmittedEventType = new GraphQLObjectType({
  name: "CommerceOfferSubmittedEvent",
  interfaces: () => [CommerceEventInterfaceType],
  fields: () => ({
    createdAt: date(undefined, true),
    offer: { type: new GraphQLNonNull(CommerceOfferType) },
  }),
})

export const CommerceOrderType = new GraphQLInterfaceType({
  name: "CommerceOrder",
  description: "Order",
  resolveType: ({ __typename }) => __typename,
  fields: () => ({
    artsyCollectsTaxes: {
      type: GraphQLBoolean,
      description:
        "Whether Artsy collects taxes (e.g., sales tax or VAT) on this order.",
    },
    artsyRemitsTaxes: { type: GraphQLBoolean },
    artsyTotal: commerceAmount("artsyTotal"),
    artsyTotalCents: { type: GraphQLInt },
    artworkDetails: { type: GraphQLString },
    availablePaymentMethods: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(CommercePaymentMethodEnumType))
      ),
    },
    bankAccountId: { type: GraphQLString },
    buyer: { type: new GraphQLNonNull(CommerceOrderPartyUnionType) },
    buyerDetails: buyerDetailsField,
    buyerPhoneNumber: { type: GraphQLString },
    buyerPhoneNumberCountryCode: { type: GraphQLString },
    buyerProfile: buyerProfileField,
    buyerTotal: commerceAmount("buyerTotal"),
    buyerTotalCents: { type: GraphQLInt },
    code: { type: new GraphQLNonNull(GraphQLString) },
    commissionFee: commerceAmount("commissionFee"),
    commissionFeeCents: { type: GraphQLInt },
    commissionRate: { type: GraphQLFloat },
    conditionsOfSale: { type: GraphQLString },
    createdAt: date(undefined, true),
    creditCard: creditCardField,
    creditCardId: { type: GraphQLString },
    creditCardWalletType: { type: GraphQLString },
    currencyCode: { type: new GraphQLNonNull(GraphQLString) },
    displayCommissionRate: { type: GraphQLString },
    displayState: {
      type: new GraphQLNonNull(CommerceOrderDisplayStateEnumType),
    },
    id: { type: new GraphQLNonNull(GraphQLID) },
    impulseConversationId: { type: GraphQLString },
    internalID: { type: new GraphQLNonNull(GraphQLID) },
    itemsTotal: commerceAmount("itemsTotal"),
    itemsTotalCents: {
      type: GraphQLInt,
      description:
        "Item total in cents, for Offer Orders this field reflects current offer",
    },
    lastApprovedAt: date(),
    lastSubmittedAt: date(),
    lastTransactionFailed: { type: GraphQLBoolean },
    lastTransactionFailureCode: { type: GraphQLString },
    lineItems: {
      type: CommerceLineItemConnectionType,
      args: {
        after: {
          type: GraphQLString,
          description:
            "Returns the elements in the list that come after the specified cursor.",
        },
        before: {
          type: GraphQLString,
          description:
            "Returns the elements in the list that come before the specified cursor.",
        },
        first: {
          type: GraphQLInt,
          description: "Returns the first _n_ elements from the list.",
        },
        last: {
          type: GraphQLInt,
          description: "Returns the last _n_ elements from the list.",
        },
      },
    },
    mode: { type: CommerceOrderModeEnumType },
    orderHistory: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(CommerceOrderEventUnionType))
      ),
    },
    orderUpdateState: { type: GraphQLString },
    paymentMethod: { type: CommercePaymentMethodEnumType },
    paymentMethodDetails: paymentMethodDetailsField,
    paymentSet: { type: new GraphQLNonNull(GraphQLBoolean) },
    requestedFulfillment: { type: CommerceRequestedFulfillmentUnionType },
    requireIdentityVerification: {
      type: new GraphQLNonNull(GraphQLBoolean),
      description:
        "Whether the buyer needs to complete identity verification to make this purchase.",
    },
    seller: { type: new GraphQLNonNull(CommerceOrderPartyUnionType) },
    sellerDetails: sellerDetailsField,
    sellerTotal: commerceAmount("sellerTotal"),
    sellerTotalCents: { type: GraphQLInt },
    shippingRadius: { type: GraphQLString },
    shippingTotal: commerceAmount("shippingTotal"),
    shippingTotalCents: { type: GraphQLInt },
    source: { type: new GraphQLNonNull(CommerceOrderSourceEnumType) },
    state: { type: new GraphQLNonNull(CommerceOrderStateEnumType) },
    stateExpiresAt: date(),
    stateReason: { type: GraphQLString },
    stateUpdatedAt: date(),
    stripeConfirmationToken: { type: GraphQLString },
    taxTotal: commerceAmount("taxTotal"),
    taxTotalCents: { type: GraphQLInt },
    taxTypes: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(CommerceTaxTypeEnumType))
      ),
    },
    totalListPrice: commerceAmount("totalListPrice"),
    totalListPriceCents: { type: new GraphQLNonNull(GraphQLInt) },
    transactionFee: commerceAmount("transactionFee"),
    transactionFeeCents: { type: GraphQLInt },
    updatedAt: date(undefined, true),
  }),
})

export const CommerceOrderConnectionWithTotalCountType = new GraphQLObjectType({
  name: "CommerceOrderConnectionWithTotalCount",
  description: "The connection type for Order.",
  fields: () => ({
    edges: {
      type: new GraphQLList(CommerceOrderEdgeType),
      description: "A list of edges.",
    },
    nodes: {
      type: new GraphQLList(CommerceOrderType),
      description: "A list of nodes.",
    },
    pageCursors: { type: CommercePageCursorsType },
    pageInfo: {
      type: new GraphQLNonNull(CommercePageInfoType),
      description: "Information to aid in pagination.",
    },
    totalCount: { type: GraphQLInt },
    totalPages: { type: GraphQLInt },
  }),
})

export const CommerceOrderEdgeType = new GraphQLObjectType({
  name: "CommerceOrderEdge",
  description: "An edge in a connection.",
  fields: () => ({
    cursor: {
      type: new GraphQLNonNull(GraphQLString),
      description: "A cursor for use in pagination.",
    },
    node: {
      type: CommerceOrderType,
      description: "The item at the end of the edge.",
    },
  }),
})

export const CommerceOrderEventUnionType = new GraphQLUnionType({
  name: "CommerceOrderEventUnion",
  description: "Represents either a state change or new offer",
  types: () => [
    CommerceOfferSubmittedEventType,
    CommerceOrderStateChangedEventType,
  ],
  resolveType: ({ __typename }) => __typename,
})

export const CommerceOrderPartyUnionType = new GraphQLUnionType({
  name: "CommerceOrderPartyUnion",
  description: "Represents either a partner or a user",
  types: () => [CommercePartnerType, CommerceUserType],
  resolveType: ({ __typename }) => __typename,
})

export const CommerceOrderStateChangedEventType = new GraphQLObjectType({
  name: "CommerceOrderStateChangedEvent",
  interfaces: () => [CommerceEventInterfaceType],
  fields: () => ({
    createdAt: date(undefined, true),
    orderUpdateState: { type: GraphQLString },
    state: { type: new GraphQLNonNull(CommerceOrderStateEnumType) },
    stateReason: { type: GraphQLString },
  }),
})

export const CommercePageCursorType = new GraphQLObjectType({
  name: "CommercePageCursor",
  fields: () => ({
    cursor: {
      type: new GraphQLNonNull(GraphQLString),
      description: "first cursor on the page",
    },
    isCurrent: {
      type: new GraphQLNonNull(GraphQLBoolean),
      description: "is this the current page?",
    },
    page: {
      type: new GraphQLNonNull(GraphQLInt),
      description: "page number out of totalPages",
    },
  }),
})

export const CommercePageCursorsType = new GraphQLObjectType({
  name: "CommercePageCursors",
  fields: () => ({
    around: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(CommercePageCursorType))
      ),
    },
    first: {
      type: CommercePageCursorType,
      description: "optional, may be included in field around",
    },
    last: {
      type: CommercePageCursorType,
      description: "optional, may be included in field around",
    },
    previous: { type: CommercePageCursorType },
  }),
})

export const CommercePageInfoType = new GraphQLObjectType({
  name: "CommercePageInfo",
  description: "Information about pagination in a connection.",
  fields: () => ({
    endCursor: {
      type: GraphQLString,
      description: "When paginating forwards, the cursor to continue.",
    },
    hasNextPage: {
      type: new GraphQLNonNull(GraphQLBoolean),
      description: "When paginating forwards, are there more items?",
    },
    hasPreviousPage: {
      type: new GraphQLNonNull(GraphQLBoolean),
      description: "When paginating backwards, are there more items?",
    },
    startCursor: {
      type: GraphQLString,
      description: "When paginating backwards, the cursor to continue.",
    },
  }),
})

export const CommercePartnerType = new GraphQLObjectType({
  name: "CommercePartner",
  fields: () => ({
    id: { type: new GraphQLNonNull(GraphQLString) },
    type: { type: new GraphQLNonNull(GraphQLString) },
  }),
})

export const CommercePickupType = new GraphQLObjectType({
  name: "CommercePickup",
  fields: () => ({
    fulfillmentType: { type: new GraphQLNonNull(GraphQLString) },
    phoneNumber: { type: GraphQLString },
  }),
})

export const CommerceRequestedFulfillmentUnionType = new GraphQLUnionType({
  name: "CommerceRequestedFulfillmentUnion",
  description: "Represents either a shipping information or pickup",
  types: () => [CommercePickupType, CommerceShipType, CommerceShipArtaType],
  resolveType: ({ __typename }) => __typename,
})

export const CommerceShipType = new GraphQLObjectType({
  name: "CommerceShip",
  fields: () => ({
    addressLine1: { type: GraphQLString },
    addressLine2: { type: GraphQLString },
    city: { type: GraphQLString },
    country: { type: GraphQLString },
    name: { type: GraphQLString },
    phoneNumber: { type: GraphQLString },
    postalCode: { type: GraphQLString },
    region: { type: GraphQLString },
  }),
})

export const CommerceShipArtaType = new GraphQLObjectType({
  name: "CommerceShipArta",
  fields: () => ({
    addressLine1: { type: GraphQLString },
    addressLine2: { type: GraphQLString },
    city: { type: GraphQLString },
    country: { type: GraphQLString },
    name: { type: GraphQLString },
    phoneNumber: { type: GraphQLString },
    postalCode: { type: GraphQLString },
    region: { type: GraphQLString },
  }),
})

export const CommerceUserType = new GraphQLObjectType({
  name: "CommerceUser",
  fields: () => ({
    id: { type: new GraphQLNonNull(GraphQLString) },
  }),
})
