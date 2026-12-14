import { readFileSync } from "fs"
import {
  FilterRootFields,
  RenameRootFields,
  RenameTypes,
  TransformInterfaceFields,
  TransformObjectFields,
} from "@graphql-tools/wrap"
import type { SubschemaConfig } from "@graphql-tools/delegate"
import { buildSchema, GraphQLError } from "graphql"
import { ReplaceCommerceDateTimeType } from "./transformers/replaceCommerceDateTimeType"

/**
 * The `Commerce*` types, from Exchange's SDL. Every public root field is
 * resolved from Exchange REST (see `v2/stitching.ts`), so nothing executes
 * against Exchange GraphQL anymore.
 */
export const exchangeSubschemaConfig = (transforms): SubschemaConfig => {
  const exchangeSDL = readFileSync("src/data/exchange.graphql", "utf8")
  return {
    schema: buildSchema(exchangeSDL, { assumeValidSDL: true }),
    executor: () => {
      throw new GraphQLError("Exchange GraphQL is no longer called")
    },
    transforms,
  }
}

export const transformsForExchange = [
  // Apply a prefix to all the typenames
  new RenameTypes((name) => {
    return `Commerce${name}`
  }),
  // Rename all the root fields to be camelCased
  new RenameRootFields(
    (_operation, name) =>
      `commerce${name.charAt(0).toUpperCase() + name.slice(1)}`
  ),
  // replace CommerceDateTime field with MP's dateField
  new TransformInterfaceFields(ReplaceCommerceDateTimeType),
  new TransformObjectFields(ReplaceCommerceDateTimeType),
]

/** Exchange root fields without a REST resolver, hidden from MP's schema */
export const hiddenExchangeRootFields = new Set([
  // No client usage (Force, Eigen, Volt and Datadog checked)
  "commerceAbandonedOrders",
  "commerceCompetingOrders",
  "commerceConfirmFulfillment",
  "commerceLineItems",
  "commerceUpdateImpulseConversationId",
  // Legacy checkout, replaced by Order2. Only scanner traffic (30d to Dec 2026)
  "commerceAddInitialOfferToOrder",
  "commerceBankAccountBalance",
  "commerceCreateBankDebitSetupForOrder",
  "commerceSelectShippingOption",
  "commerceSetPayment",
  "commerceSetPaymentByStripeIntent",
  "commerceSetShipping",
  "commerceSubmitOrder",
  "commerceSubmitOrderWithOffer",
  // Replaced by `createInquiryOrder` and `createInquiryOfferOrder`
  "commerceCreateInquiryOfferOrderWithArtwork",
  "commerceCreateInquiryOrderWithArtwork",
])

export const publicTransformsForExchange = [
  ...transformsForExchange,
  new FilterRootFields(
    (_operation, fieldName) => !hiddenExchangeRootFields.has(fieldName)
  ),
]
