import {
  GraphQLBoolean,
  GraphQLFieldConfig,
  GraphQLInt,
  GraphQLNonNull,
  GraphQLString,
} from "graphql"
import Artwork, { ArtworkType } from "schema/v2/artwork"
import { ArtworkOrEditionSetType } from "schema/v2/artworkOrEditionSet"
import ArtworkVersion, { ArtworkVersionType } from "schema/v2/artwork_version"
import { BankAccount } from "schema/v2/bank_account"
import {
  CollectorProfileForUser,
  CollectorProfileType,
} from "schema/v2/CollectorProfile/collectorProfile"
import Conversation, { ConversationType } from "schema/v2/conversation"
import { CreditCard, CreditCardType } from "schema/v2/credit_card"
import { OrderPartyUnionType } from "schema/v2/ecommerce/types/order_party_union"
import { amount } from "schema/v2/fields/money"
import { PaymentMethodUnion } from "schema/v2/payment_method_union"
import { ResolverContext } from "types/graphql"

/**
 * Fields Metaphysics adds to the Exchange order types, ported from the
 * stitching extensions in `lib/stitching/exchange/v2/stitching.ts`. Each one
 * resolves locally from the ids on the order instead of delegating to MP's
 * own root fields.
 */

type CommerceField = GraphQLFieldConfig<any, ResolverContext>

/**
 * A formatted amount read from `<name>Cents` and `currencyCode`. The args
 * match the stitched `amountSDL`, so the schema stays the same.
 */
export const commerceAmount = (name: string): CommerceField => ({
  type: GraphQLString,
  args: {
    decimal: { type: GraphQLString, defaultValue: "." },
    format: { type: GraphQLString, defaultValue: "%s%v" },
    precision: { type: GraphQLInt, defaultValue: 0 },
    symbol: { type: GraphQLString },
    thousand: { type: GraphQLString, defaultValue: "," },
  },
  resolve: (parent, args) =>
    amount(() => parent[`${name}Cents`]).resolve(parent, args),
})

/** Relay pagination args, as Exchange declares them on its connections. */
export const commerceConnectionArgs = {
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
}

// CommerceUser / CommercePartner → MP's User / Partner
const partyDetailsField = (from: string): CommerceField => ({
  type: OrderPartyUnionType,
  resolve: async (parent, _args, { partnerLoader, userByIDLoader }) => {
    const party = parent[from]
    if (!party?.id) return null

    if (party.__typename === "CommerceUser") {
      const user = await userByIDLoader?.(party.id)
      return user ? { ...user, __typename: "User" } : null
    }

    const partner = await partnerLoader(party.id)
    return { ...partner, __typename: "Partner" }
  },
})

export const buyerDetailsField = partyDetailsField("buyer")
export const sellerDetailsField = partyDetailsField("seller")
export const fromDetailsField = partyDetailsField("from")

export const buyerProfileField: CommerceField = {
  type: CollectorProfileType,
  resolve: (parent, _args, context, info) => {
    const userID = parent.buyer?.id
    if (!userID) return null

    return CollectorProfileForUser.resolve!(
      undefined,
      { userID },
      context,
      info
    )
  },
}

export const creditCardField: CommerceField = {
  type: CreditCardType,
  resolve: ({ creditCardId }, _args, context, info) =>
    creditCardId
      ? CreditCard.resolve!(undefined, { id: creditCardId }, context, info)
      : null,
}

export const paymentMethodDetailsField: CommerceField = {
  type: PaymentMethodUnion,
  resolve: async (
    { bankAccountId, creditCardId, paymentMethod },
    _args,
    context,
    info
  ) => {
    if (paymentMethod === "CREDIT_CARD" && creditCardId) {
      const creditCard = await CreditCard.resolve!(
        undefined,
        { id: creditCardId },
        context,
        info
      )
      return creditCard && { ...creditCard, __typename: "CreditCard" }
    }

    if (
      (paymentMethod === "US_BANK_ACCOUNT" || paymentMethod === "SEPA_DEBIT") &&
      bankAccountId
    ) {
      const bankAccount = await BankAccount.resolve!(
        undefined,
        { id: bankAccountId },
        context,
        info
      )
      return bankAccount && { ...bankAccount, __typename: "BankAccount" }
    }

    if (paymentMethod === "WIRE_TRANSFER") {
      return { __typename: "WireTransfer", isManualPayment: true }
    }

    return null
  },
}

export const isInquiryOrderField: CommerceField = {
  type: new GraphQLNonNull(GraphQLBoolean),
  resolve: ({ impulseConversationId }) => Boolean(impulseConversationId),
}

export const conversationField: CommerceField = {
  type: ConversationType,
  resolve: ({ impulseConversationId }, _args, context, info) =>
    impulseConversationId
      ? Conversation.resolve!(
          undefined,
          { id: impulseConversationId },
          context,
          info
        )
      : null,
}

export const artworkField: CommerceField = {
  type: ArtworkType,
  resolve: ({ artworkId }, _args, context, info) =>
    Artwork.resolve!(undefined, { id: artworkId }, context, info),
}

export const artworkVersionField: CommerceField = {
  type: ArtworkVersionType,
  resolve: ({ artworkVersionId }, _args, context, info) =>
    ArtworkVersion.resolve!(undefined, { id: artworkVersionId }, context, info),
}

export const artworkOrEditionSetField: CommerceField = {
  type: ArtworkOrEditionSetType,
  resolve: async ({ artworkId, editionSetId }, _args, { artworkLoader }) => {
    const artwork = await artworkLoader(artworkId)
    if (!artwork) return null
    if (!editionSetId) return { ...artwork, __typename: "Artwork" }

    const editionSet = (artwork.edition_sets ?? []).find(
      ({ id }) => id === editionSetId
    )
    return editionSet ? { ...editionSet, __typename: "EditionSet" } : null
  },
}
