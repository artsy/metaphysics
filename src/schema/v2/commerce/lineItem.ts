import {
  GraphQLBoolean,
  GraphQLID,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql"
import { date } from "schema/v2/fields/date"
import { CommerceEeiFormStatusEnumType } from "./enums"
import {
  artworkField,
  artworkOrEditionSetField,
  artworkVersionField,
  commerceAmount,
} from "./fields"
import { CommerceOrderType, CommercePageInfoType } from "./order"

export const CommerceFulfillmentType = new GraphQLObjectType({
  name: "CommerceFulfillment",
  description: "A Fulfillment for an order",
  fields: () => ({
    courier: { type: new GraphQLNonNull(GraphQLString) },
    createdAt: date(undefined, true),
    estimatedDelivery: date(undefined, true),
    id: { type: new GraphQLNonNull(GraphQLID) },
    internalID: { type: new GraphQLNonNull(GraphQLID) },
    notes: { type: GraphQLString },
    trackingId: { type: GraphQLString },
    updatedAt: date(undefined, true),
  }),
})

export const CommerceFulfillmentConnectionType = new GraphQLObjectType({
  name: "CommerceFulfillmentConnection",
  description: "The connection type for Fulfillment.",
  fields: () => ({
    edges: {
      type: new GraphQLList(CommerceFulfillmentEdgeType),
      description: "A list of edges.",
    },
    nodes: {
      type: new GraphQLList(CommerceFulfillmentType),
      description: "A list of nodes.",
    },
    pageInfo: {
      type: new GraphQLNonNull(CommercePageInfoType),
      description: "Information to aid in pagination.",
    },
  }),
})

export const CommerceFulfillmentEdgeType = new GraphQLObjectType({
  name: "CommerceFulfillmentEdge",
  description: "An edge in a connection.",
  fields: () => ({
    cursor: {
      type: new GraphQLNonNull(GraphQLString),
      description: "A cursor for use in pagination.",
    },
    node: {
      type: CommerceFulfillmentType,
      description: "The item at the end of the edge.",
    },
  }),
})

export const CommerceLineItemType = new GraphQLObjectType({
  name: "CommerceLineItem",
  description: "A Line Item",
  fields: () => ({
    artwork: artworkField,
    artworkId: { type: new GraphQLNonNull(GraphQLString) },
    artworkOrEditionSet: artworkOrEditionSetField,
    artworkVersion: artworkVersionField,
    artworkVersionId: { type: new GraphQLNonNull(GraphQLString) },
    commissionFee: commerceAmount("commissionFee"),
    commissionFeeCents: { type: GraphQLInt },
    createdAt: date(undefined, true),
    editionSetId: { type: GraphQLString },
    fulfillments: {
      type: CommerceFulfillmentConnectionType,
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
    id: { type: new GraphQLNonNull(GraphQLID) },
    internalID: { type: new GraphQLNonNull(GraphQLID) },
    listPrice: commerceAmount("listPrice"),
    listPriceCents: { type: new GraphQLNonNull(GraphQLInt) },
    order: { type: new GraphQLNonNull(CommerceOrderType) },
    partnerOfferId: { type: GraphQLString },
    priceCents: {
      type: new GraphQLNonNull(GraphQLInt),
      deprecationReason: "switch to use listPriceCents",
    },
    quantity: { type: new GraphQLNonNull(GraphQLInt) },
    selectedShippingQuote: { type: CommerceShippingQuoteType },
    shipment: { type: CommerceShipmentType },
    shippingQuoteOptions: {
      type: CommerceShippingQuoteConnectionType,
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
    shippingTotal: commerceAmount("shippingTotal"),
    shippingTotalCents: { type: GraphQLInt },
    updatedAt: date(undefined, true),
  }),
})

export const CommerceLineItemConnectionType = new GraphQLObjectType({
  name: "CommerceLineItemConnection",
  description: "The connection type for LineItem.",
  fields: () => ({
    edges: {
      type: new GraphQLList(CommerceLineItemEdgeType),
      description: "A list of edges.",
    },
    nodes: {
      type: new GraphQLList(CommerceLineItemType),
      description: "A list of nodes.",
    },
    pageInfo: {
      type: new GraphQLNonNull(CommercePageInfoType),
      description: "Information to aid in pagination.",
    },
  }),
})

export const CommerceLineItemEdgeType = new GraphQLObjectType({
  name: "CommerceLineItemEdge",
  description: "An edge in a connection.",
  fields: () => ({
    cursor: {
      type: new GraphQLNonNull(GraphQLString),
      description: "A cursor for use in pagination.",
    },
    node: {
      type: CommerceLineItemType,
      description: "The item at the end of the edge.",
    },
  }),
})

export const CommerceShipmentType = new GraphQLObjectType({
  name: "CommerceShipment",
  description: "A shipment",
  fields: () => ({
    bookedAt: { type: GraphQLString },
    carrierName: { type: GraphQLString },
    contactEmail: { type: GraphQLString },
    contactName: { type: GraphQLString },
    contactPhone: { type: GraphQLString },
    createdAt: date(undefined, true),
    deliveryEnd: date(),
    deliveryStart: date(),
    deliveryWindowModifier: { type: GraphQLString },
    eeiFormStatus: { type: CommerceEeiFormStatusEnumType },
    estimatedDeliveryWindow: { type: GraphQLString },
    estimatedPickupWindow: { type: GraphQLString },
    id: { type: new GraphQLNonNull(GraphQLID) },
    labelUrl: { type: GraphQLString },
    pickupEnd: date(),
    pickupStart: date(),
    pickupWindowModifier: { type: GraphQLString },
    priceCents: { type: new GraphQLNonNull(GraphQLInt) },
    priceCurrency: { type: new GraphQLNonNull(GraphQLString) },
    status: { type: GraphQLString },
    trackingNumber: { type: GraphQLString },
    trackingUrl: { type: GraphQLString },
    updatedAt: date(undefined, true),
  }),
})

export const CommerceShippingQuoteType = new GraphQLObjectType({
  name: "CommerceShippingQuote",
  description: "A shipping quote",
  fields: () => ({
    createdAt: date(undefined, true),
    currencyCode: { type: new GraphQLNonNull(GraphQLString) },
    displayName: { type: new GraphQLNonNull(GraphQLString) },
    id: { type: new GraphQLNonNull(GraphQLID) },
    isSelected: { type: new GraphQLNonNull(GraphQLBoolean) },
    name: { type: GraphQLString },
    price: commerceAmount("price"),
    priceCents: { type: new GraphQLNonNull(GraphQLInt) },
    priceCurrency: { type: new GraphQLNonNull(GraphQLString) },
    tier: { type: new GraphQLNonNull(GraphQLString) },
    typeName: { type: new GraphQLNonNull(GraphQLString) },
    updatedAt: date(undefined, true),
  }),
})

export const CommerceShippingQuoteConnectionType = new GraphQLObjectType({
  name: "CommerceShippingQuoteConnection",
  description: "The connection type for ShippingQuote.",
  fields: () => ({
    edges: {
      type: new GraphQLList(CommerceShippingQuoteEdgeType),
      description: "A list of edges.",
    },
    nodes: {
      type: new GraphQLList(CommerceShippingQuoteType),
      description: "A list of nodes.",
    },
    pageInfo: {
      type: new GraphQLNonNull(CommercePageInfoType),
      description: "Information to aid in pagination.",
    },
  }),
})

export const CommerceShippingQuoteEdgeType = new GraphQLObjectType({
  name: "CommerceShippingQuoteEdge",
  description: "An edge in a connection.",
  fields: () => ({
    cursor: {
      type: new GraphQLNonNull(GraphQLString),
      description: "A cursor for use in pagination.",
    },
    node: {
      type: CommerceShippingQuoteType,
      description: "The item at the end of the edge.",
    },
  }),
})
