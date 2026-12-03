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
import { CommerceOrderParticipantEnumType } from "./enums"
import { commerceAmount, fromDetailsField } from "./fields"
import {
  CommerceOrderPartyUnionType,
  CommerceOrderType,
  CommercePageInfoType,
} from "./order"

export const CommerceOfferType = new GraphQLObjectType({
  name: "CommerceOffer",
  description: "An Offer",
  fields: () => ({
    amount: commerceAmount("amount"),
    amountCents: { type: new GraphQLNonNull(GraphQLInt) },
    buyerTotal: commerceAmount("buyerTotal"),
    buyerTotalCents: { type: GraphQLInt },
    createdAt: date(undefined, true),
    creatorId: { type: new GraphQLNonNull(GraphQLString) },
    currencyCode: { type: new GraphQLNonNull(GraphQLString) },
    definesTotal: {
      type: new GraphQLNonNull(GraphQLBoolean),
      description:
        "True when this offer fills in the missing fees from the previous one",
    },
    from: { type: new GraphQLNonNull(CommerceOrderPartyUnionType) },
    fromDetails: fromDetailsField,
    fromParticipant: { type: CommerceOrderParticipantEnumType },
    hasDefiniteTotal: {
      type: new GraphQLNonNull(GraphQLBoolean),
      description:
        "True when a all the fees (shipping/tax) were calculated for the offer",
    },
    id: { type: new GraphQLNonNull(GraphQLID) },
    internalID: { type: new GraphQLNonNull(GraphQLID) },
    note: { type: GraphQLString },
    offerAmountChanged: {
      type: new GraphQLNonNull(GraphQLBoolean),
      description: "Only false when previous offer has the same amount.",
    },
    order: { type: new GraphQLNonNull(CommerceOrderType) },
    respondsTo: { type: CommerceOfferType },
    shippingTotal: commerceAmount("shippingTotal"),
    shippingTotalCents: { type: GraphQLInt },
    submittedAt: date(),
    taxTotal: commerceAmount("taxTotal"),
    taxTotalCents: { type: GraphQLInt },
  }),
})

export const CommerceOfferConnectionType = new GraphQLObjectType({
  name: "CommerceOfferConnection",
  description: "The connection type for Offer.",
  fields: () => ({
    edges: {
      type: new GraphQLList(CommerceOfferEdgeType),
      description: "A list of edges.",
    },
    nodes: {
      type: new GraphQLList(CommerceOfferType),
      description: "A list of nodes.",
    },
    pageInfo: {
      type: new GraphQLNonNull(CommercePageInfoType),
      description: "Information to aid in pagination.",
    },
  }),
})

export const CommerceOfferEdgeType = new GraphQLObjectType({
  name: "CommerceOfferEdge",
  description: "An edge in a connection.",
  fields: () => ({
    cursor: {
      type: new GraphQLNonNull(GraphQLString),
      description: "A cursor for use in pagination.",
    },
    node: {
      type: CommerceOfferType,
      description: "The item at the end of the edge.",
    },
  }),
})
