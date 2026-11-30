import { graphql, GraphQLObjectType, GraphQLSchema } from "graphql"
import gql from "lib/gql"
import { orderFromRest } from "lib/stitching/exchange/v2/restOrderMapping"
import { commerceTypes } from "../index"
import { CommerceOrderType } from "../order"

const offer = {
  id: "offer-1",
  amount_cents: 80000,
  currency_code: "USD",
  created_at: "2026-11-01T10:00:00.123Z",
  defines_total: false,
  has_definite_total: false,
  from_id: "partner-id",
  from_participant: "seller",
  from_type: "gallery",
  offer_amount_changed: true,
  responds_to_id: null,
  submitted_at: "2026-11-01T10:00:00Z",
}

const restOrder = {
  id: "order-id",
  code: "O456",
  mode: "offer",
  created_at: "2026-11-01T10:00:00.222Z",
  currency_code: "USD",
  impulse_conversation_id: "conversation-id",
  payment_method: "credit card",
  state: "submitted",
  buyer_id: "user-id",
  buyer_type: "user",
  seller_id: "partner-id",
  seller_type: "gallery",
  fulfillment_type: "pickup",
  buyer_phone_number: "555-555-5555",
  items_total_cents: 100000,
  buyer_total_cents: 103734,
  credit_card_id: "credit-card-id",
  line_items: [
    {
      id: "line-item-id",
      artwork_id: "artwork-id",
      edition_set_id: "edition-set-id",
      list_price_cents: 100000,
      quantity: 1,
      currency_code: "USD",
    },
  ],
  submitted_offers: [offer],
  last_submitted_offer: offer,
}

// A minimal schema mounting the native types, standing in for the root
// fields that will resolve orders from Exchange REST.
const schema = new GraphQLSchema({
  query: new GraphQLObjectType({
    name: "Query",
    fields: {
      order: {
        type: CommerceOrderType,
        resolve: () => orderFromRest(restOrder),
      },
    },
  }),
  types: commerceTypes,
})

const context = {
  artworkLoader: jest.fn(async () => ({
    _id: "artwork-id",
    id: "artwork-slug",
    edition_sets: [{ id: "edition-set-id" }],
  })),
  conversationLoader: jest.fn(async () => ({ id: "conversation-id" })),
  creditCardLoader: jest.fn(async () => ({
    id: "credit-card-id",
    last_digits: "4242",
  })),
  partnerLoader: jest.fn(async () => ({ _id: "partner-id", name: "Gallery" })),
  userByIDLoader: jest.fn(async () => ({ _id: "user-id", name: "Collector" })),
}

it("resolves an order mapped from Exchange REST", async () => {
  const query = gql`
    {
      order {
        __typename
        internalID
        code
        mode
        state
        createdAt
        shortCreatedAt: createdAt(format: "MMM D")
        itemsTotal(precision: 2)
        buyerTotal(precision: 2)
        buyerDetails {
          __typename
          ... on User {
            name
          }
        }
        sellerDetails {
          __typename
          ... on Partner {
            name
          }
        }
        creditCard {
          lastDigits
        }
        paymentMethodDetails {
          __typename
        }
        requestedFulfillment {
          __typename
          ... on CommercePickup {
            phoneNumber
          }
        }
        lineItems {
          edges {
            node {
              listPrice(precision: 2)
              artwork {
                internalID
              }
              artworkOrEditionSet {
                __typename
              }
            }
          }
        }
        ... on CommerceOfferOrder {
          isInquiryOrder
          conversation {
            internalID
          }
          lastOffer {
            amount(precision: 2)
            createdAt
            fromDetails {
              __typename
            }
          }
        }
      }
    }
  `

  const { data, errors } = await graphql({
    schema,
    source: query,
    contextValue: context,
  })

  expect(errors).toBeUndefined()
  expect(data!.order).toEqual({
    __typename: "CommerceOfferOrder",
    internalID: "order-id",
    code: "O456",
    mode: "OFFER",
    state: "SUBMITTED",
    createdAt: "2026-11-01T10:00:00Z",
    shortCreatedAt: "Nov 1",
    itemsTotal: "$1,000.00",
    buyerTotal: "$1,037.34",
    buyerDetails: { __typename: "User", name: "Collector" },
    sellerDetails: { __typename: "Partner", name: "Gallery" },
    creditCard: { lastDigits: "4242" },
    paymentMethodDetails: { __typename: "CreditCard" },
    requestedFulfillment: {
      __typename: "CommercePickup",
      phoneNumber: "555-555-5555",
    },
    lineItems: {
      edges: [
        {
          node: {
            listPrice: "$1,000.00",
            artwork: { internalID: "artwork-id" },
            artworkOrEditionSet: { __typename: "EditionSet" },
          },
        },
      ],
    },
    isInquiryOrder: true,
    conversation: { internalID: "conversation-id" },
    lastOffer: {
      amount: "$800.00",
      createdAt: "2026-11-01T10:00:00Z",
      fromDetails: { __typename: "Partner" },
    },
  })
})
