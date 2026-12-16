import { GraphQLFloat, GraphQLNonNull, GraphQLString } from "graphql"
import { mutationWithClientMutationId } from "graphql-relay"
import { ResolverContext } from "types/graphql"
import { CRMPurchaseType } from "./crmPurchase"
import {
  NOT_SIGNED_IN,
  responseOrErrorType,
  withGravityMutationError,
} from "./mutationHelpers"

const artworkIDField = {
  type: GraphQLString,
  description: "The internal ID of the partner’s artwork that was bought",
}

const currencyField = {
  type: GraphQLString,
  description: "ISO 4217 currency code the work sold in, e.g. USD",
}

const editionSetIDField = {
  type: GraphQLString,
  description: "The edition of the artwork that was bought",
}

const listPriceMinorField = {
  type: GraphQLFloat,
  description: "List price in minor units (e.g. cents) of the currency",
}

const notesField = { type: GraphQLString }

const salePriceMinorField = {
  type: GraphQLFloat,
  description: "Sale price in minor units (e.g. cents) of the currency",
}

const soldByField = {
  type: GraphQLString,
  description: "The internal ID of the partner user who made the sale",
}

const soldOnField = {
  type: GraphQLString,
  description: "Date of the sale, as YYYY-MM-DD",
}

// Gravity never changes the artwork's availability: clients do that themselves.
const CreateResponseOrErrorType = responseOrErrorType({
  name: "CreateCRMPurchase",
  payloadField: "crmPurchase",
  payloadType: CRMPurchaseType,
})

export const createCRMPurchaseMutation = mutationWithClientMutationId<
  any,
  any,
  ResolverContext
>({
  name: "CreateCRMPurchase",
  description:
    "Log a purchase for a CRM contact. It also appears on the contact’s timeline. Does not change the artwork’s availability.",
  inputFields: {
    artworkID: { ...artworkIDField, type: new GraphQLNonNull(GraphQLString) },
    crmContactID: { type: new GraphQLNonNull(GraphQLString) },
    currency: { ...currencyField, type: new GraphQLNonNull(GraphQLString) },
    editionSetID: editionSetIDField,
    listPriceMinor: listPriceMinorField,
    notes: notesField,
    salePriceMinor: {
      ...salePriceMinorField,
      type: new GraphQLNonNull(GraphQLFloat),
    },
    soldBy: {
      ...soldByField,
      description:
        "Defaults to the current user if they belong to the partner. null leaves it unset.",
    },
    soldOn: { ...soldOnField, type: new GraphQLNonNull(GraphQLString) },
  },
  outputFields: {
    crmPurchaseOrError: {
      type: CreateResponseOrErrorType,
      description: "On success: the created purchase",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async (
    {
      artworkID,
      crmContactID,
      currency,
      editionSetID,
      listPriceMinor,
      notes,
      salePriceMinor,
      soldBy,
      soldOn,
    },
    { createCrmPurchaseLoader }
  ) => {
    if (!createCrmPurchaseLoader) throw new Error(NOT_SIGNED_IN)

    return withGravityMutationError(() =>
      createCrmPurchaseLoader({
        artwork_id: artworkID,
        crm_contact_id: crmContactID,
        currency,
        edition_set_id: editionSetID,
        list_price_minor: listPriceMinor,
        notes,
        sale_price_minor: salePriceMinor,
        sold_by_user_id: soldBy,
        sold_on: soldOn,
      })
    )
  },
})

const UpdateResponseOrErrorType = responseOrErrorType({
  name: "UpdateCRMPurchase",
  payloadField: "crmPurchase",
  payloadType: CRMPurchaseType,
})

export const updateCRMPurchaseMutation = mutationWithClientMutationId<
  any,
  any,
  ResolverContext
>({
  name: "UpdateCRMPurchase",
  description:
    "Change a purchase and its timeline entry. Does not change the artwork’s availability.",
  inputFields: {
    id: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The internal ID of the purchase",
    },
    artworkID: artworkIDField,
    currency: currencyField,
    editionSetID: {
      ...editionSetIDField,
      description:
        "The edition of the artwork that was bought. null clears it.",
    },
    listPriceMinor: {
      ...listPriceMinorField,
      description:
        "List price in minor units (e.g. cents) of the currency. null clears it.",
    },
    notes: notesField,
    salePriceMinor: salePriceMinorField,
    soldBy: { ...soldByField, description: "null clears it" },
    soldOn: soldOnField,
  },
  outputFields: {
    crmPurchaseOrError: {
      type: UpdateResponseOrErrorType,
      description: "On success: the updated purchase",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async (
    {
      id,
      artworkID,
      currency,
      editionSetID,
      listPriceMinor,
      notes,
      salePriceMinor,
      soldBy,
      soldOn,
    },
    { updateCrmPurchaseLoader }
  ) => {
    if (!updateCrmPurchaseLoader) throw new Error(NOT_SIGNED_IN)

    return withGravityMutationError(() =>
      updateCrmPurchaseLoader(id, {
        artwork_id: artworkID,
        currency,
        edition_set_id: editionSetID,
        list_price_minor: listPriceMinor,
        notes,
        sale_price_minor: salePriceMinor,
        sold_by_user_id: soldBy,
        sold_on: soldOn,
      })
    )
  },
})

const DeleteResponseOrErrorType = responseOrErrorType({
  name: "DeleteCRMPurchase",
  payloadField: "crmPurchase",
  payloadType: CRMPurchaseType,
})

export const deleteCRMPurchaseMutation = mutationWithClientMutationId<
  any,
  any,
  ResolverContext
>({
  name: "DeleteCRMPurchase",
  description:
    "Delete a purchase and its timeline entry. Does not change the artwork’s availability.",
  inputFields: {
    id: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The internal ID of the purchase",
    },
  },
  outputFields: {
    crmPurchaseOrError: {
      type: DeleteResponseOrErrorType,
      description: "On success: the removed purchase",
      resolve: (result) => result,
    },
  },
  mutateAndGetPayload: async ({ id }, { deleteCrmPurchaseLoader }) => {
    if (!deleteCrmPurchaseLoader) throw new Error(NOT_SIGNED_IN)

    return withGravityMutationError(() => deleteCrmPurchaseLoader(id))
  },
})
