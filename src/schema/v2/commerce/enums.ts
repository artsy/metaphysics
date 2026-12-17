import { GraphQLEnumType, GraphQLScalarType } from "graphql"

export const CommerceBuyerOfferActionEnumType = new GraphQLEnumType({
  name: "CommerceBuyerOfferActionEnum",
  values: {
    OFFER_ACCEPTED: {
      value: "OFFER_ACCEPTED",
      description: "Buyer's offer is accepted and final",
    },
    OFFER_ACCEPTED_CONFIRM_NEEDED: {
      value: "OFFER_ACCEPTED_CONFIRM_NEEDED",
      description: "Buyer's offer accepted, needs to confirm tax and shipping",
    },
    OFFER_RECEIVED: {
      value: "OFFER_RECEIVED",
      description: "Buyer received a counter offer",
    },
    OFFER_RECEIVED_CONFIRM_NEEDED: {
      value: "OFFER_RECEIVED_CONFIRM_NEEDED",
      description:
        "Buyer received a counter, offer needs to confirm tax and shipping",
    },
    PAYMENT_FAILED: {
      value: "PAYMENT_FAILED",
      description: "Buyer's payment failed",
    },
    PROVISIONAL_OFFER_ACCEPTED: {
      value: "PROVISIONAL_OFFER_ACCEPTED",
      description: "Provisional offer is accepted and tax/shipping confirmed",
    },
  },
})

export const CommerceCancelReasonTypeEnumType = new GraphQLEnumType({
  name: "CommerceCancelReasonTypeEnum",
  values: {
    ADMIN_CANCELED: {
      value: "ADMIN_CANCELED",
      description: "cancelation reason is: admin_canceled",
    },
    ADMIN_FAILED_REVIEW: {
      value: "ADMIN_FAILED_REVIEW",
      description: "cancelation reason is: admin_failed_review",
    },
    BUYER_LAPSED: {
      value: "BUYER_LAPSED",
      description: "cancelation reason is: buyer_lapsed",
    },
    BUYER_REJECTED: {
      value: "BUYER_REJECTED",
      description: "cancelation reason is: buyer_rejected",
    },
    FUNDS_NOT_RECEIVED: {
      value: "FUNDS_NOT_RECEIVED",
      description: "cancelation reason is: funds_not_received",
    },
    SELLER_LAPSED: {
      value: "SELLER_LAPSED",
      description: "cancelation reason is: seller_lapsed",
    },
    SELLER_REJECTED: {
      value: "SELLER_REJECTED",
      description: "cancelation reason is: seller_rejected",
    },
    SELLER_REJECTED_ARTWORK_UNAVAILABLE: {
      value: "SELLER_REJECTED_ARTWORK_UNAVAILABLE",
      description: "cancelation reason is: seller_rejected_artwork_unavailable",
    },
    SELLER_REJECTED_OFFER_TOO_LOW: {
      value: "SELLER_REJECTED_OFFER_TOO_LOW",
      description: "cancelation reason is: seller_rejected_offer_too_low",
    },
    SELLER_REJECTED_OTHER: {
      value: "SELLER_REJECTED_OTHER",
      description: "cancelation reason is: seller_rejected_other",
    },
    SELLER_REJECTED_SHIPPING_UNAVAILABLE: {
      value: "SELLER_REJECTED_SHIPPING_UNAVAILABLE",
      description:
        "cancelation reason is: seller_rejected_shipping_unavailable",
    },
  },
})

export const CommerceDateType = new GraphQLScalarType({
  name: "CommerceDate",
  description: "Date in YYYY-MM-DD format",
})

export const CommerceEeiFormStatusEnumType = new GraphQLEnumType({
  name: "CommerceEeiFormStatusEnum",
  values: {
    APPROVED: { value: "APPROVED", description: "approved" },
    CLEARED: { value: "CLEARED", description: "cleared" },
    PENDING: { value: "PENDING", description: "pending" },
    REJECTED: { value: "REJECTED", description: "rejected" },
    SUBMITTED: { value: "SUBMITTED", description: "submitted" },
  },
})

export const CommerceOrderConnectionFilterEnumType = new GraphQLEnumType({
  name: "CommerceOrderConnectionFilterEnum",
  values: {
    PAYMENT_FAILED: {
      value: "PAYMENT_FAILED",
      description: "payment failure preventing order from processing further",
    },
  },
})

export const CommerceOrderConnectionSortEnumType = new GraphQLEnumType({
  name: "CommerceOrderConnectionSortEnum",
  description: "Fields to sort by",
  values: {
    STATE_EXPIRES_AT_ASC: {
      value: "STATE_EXPIRES_AT_ASC",
      description:
        "Sort by the timestamp the state of the order expires at in ascending order",
    },
    STATE_EXPIRES_AT_DESC: {
      value: "STATE_EXPIRES_AT_DESC",
      description:
        "Sort by the timestamp the state of the order expires at in descending order",
    },
    STATE_UPDATED_AT_ASC: {
      value: "STATE_UPDATED_AT_ASC",
      description:
        "Sort by the timestamp the state of order was last updated in ascending order",
    },
    STATE_UPDATED_AT_DESC: {
      value: "STATE_UPDATED_AT_DESC",
      description:
        "Sort by the timestamp the state of order was last updated in descending order",
    },
    UPDATED_AT_ASC: {
      value: "UPDATED_AT_ASC",
      description:
        "Sort by the timestamp the order was last updated in ascending order",
    },
    UPDATED_AT_DESC: {
      value: "UPDATED_AT_DESC",
      description:
        "Sort by the timestamp the order was last updated in descending order",
    },
  },
})

export const CommerceOrderDisplayStateEnumType = new GraphQLEnumType({
  name: "CommerceOrderDisplayStateEnum",
  values: {
    ABANDONED: {
      value: "ABANDONED",
      description: "order is abandoned by buyer and never submitted",
    },
    APPROVED: { value: "APPROVED", description: "order is approved by seller" },
    CANCELED: { value: "CANCELED", description: "order is canceled" },
    FULFILLED: {
      value: "FULFILLED",
      description: "order is fulfilled by seller",
    },
    IN_TRANSIT: {
      value: "IN_TRANSIT",
      description: "order has been collected and is with shipper",
    },
    PAYMENT_FAILED: {
      value: "PAYMENT_FAILED",
      description: "order is submitted by buyer but payment processing failed",
    },
    PENDING: {
      value: "PENDING",
      description: "order is still pending submission by buyer",
    },
    PROCESSING: {
      value: "PROCESSING",
      description: "order is approved but not yet sent out",
    },
    PROCESSING_APPROVAL: {
      value: "PROCESSING_APPROVAL",
      description:
        "order approval is processing and will be updated when complete",
    },
    REFUNDED: {
      value: "REFUNDED",
      description: "order is refunded after being approved or fulfilled",
    },
    SUBMITTED: {
      value: "SUBMITTED",
      description: "order is submitted by buyer",
    },
  },
})

export const CommerceOrderModeEnumType = new GraphQLEnumType({
  name: "CommerceOrderModeEnum",
  values: {
    BUY: { value: "BUY", description: "Buy Order" },
    OFFER: { value: "OFFER", description: "Offer Order" },
  },
})

export const CommerceOrderParticipantEnumType = new GraphQLEnumType({
  name: "CommerceOrderParticipantEnum",
  values: {
    BUYER: { value: "BUYER", description: "Participant on the buyer side" },
    SELLER: { value: "SELLER", description: "Participant on the seller side" },
  },
})

export const CommerceOrderSourceEnumType = new GraphQLEnumType({
  name: "CommerceOrderSourceEnum",
  values: {
    artwork_page: {
      value: "artwork_page",
      description: "The order was originated on the artwork page",
    },
    inquiry: {
      value: "inquiry",
      description: "The order was originated on a conversation",
    },
    partner_offer: {
      value: "partner_offer",
      description: "The order was originated from a partner offer",
    },
    private_sale: {
      value: "private_sale",
      description:
        "The order was originated from a private sale. Private sales are retired; kept for historical orders.",
    },
  },
})

export const CommerceOrderStateEnumType = new GraphQLEnumType({
  name: "CommerceOrderStateEnum",
  values: {
    ABANDONED: {
      value: "ABANDONED",
      description: "order is abandoned by buyer and never submitted",
    },
    APPROVED: { value: "APPROVED", description: "order is approved by seller" },
    CANCELED: { value: "CANCELED", description: "order is canceled" },
    FULFILLED: {
      value: "FULFILLED",
      description: "order is fulfilled by seller",
    },
    IN_REVIEW: {
      value: "IN_REVIEW",
      description: "order is undergoing review by Artsy admins",
    },
    PENDING: {
      value: "PENDING",
      description: "order is still pending submission by buyer",
    },
    PROCESSING_APPROVAL: {
      value: "PROCESSING_APPROVAL",
      description:
        "order approval is processing and will be updated when complete",
    },
    REFUNDED: {
      value: "REFUNDED",
      description: "order is refunded after being approved or fulfilled",
    },
    SUBMITTED: {
      value: "SUBMITTED",
      description: "order is submitted by buyer",
    },
  },
})

export const CommercePaymentMethodEnumType = new GraphQLEnumType({
  name: "CommercePaymentMethodEnum",
  values: {
    CREDIT_CARD: { value: "CREDIT_CARD", description: "Credit Card" },
    SEPA_DEBIT: { value: "SEPA_DEBIT", description: "SEPA" },
    US_BANK_ACCOUNT: {
      value: "US_BANK_ACCOUNT",
      description: "US Bank Account",
    },
    WIRE_TRANSFER: { value: "WIRE_TRANSFER", description: "Wire Transfer" },
  },
})

export const CommerceTaxTypeEnumType = new GraphQLEnumType({
  name: "CommerceTaxTypeEnum",
  values: {
    SALES_TAX: { value: "SALES_TAX", description: "U.S. sales tax." },
    VAT: { value: "VAT", description: "Value-added tax." },
  },
})
