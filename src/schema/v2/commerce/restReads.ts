import { GraphQLError, GraphQLResolveInfo } from "graphql"
import { computeTotalPages } from "schema/v2/fields/pagination"
import {
  connection,
  EXCHANGE_MAX_PAGE_SIZE,
  orderFromRest,
  RestRecord,
  restFieldsFor,
  selectedRestFields,
} from "./restOrderMapping"

/**
 * Serves the Commerce reads from Exchange REST. See restOrderMapping.ts
 * for how orders are mapped. A query REST can't serve errors.
 */

type OrderListLoader = (
  params: Record<string, unknown>
) => Promise<{ body: RestRecord[]; headers: Record<string, string> }>

type BuyerActivityLoader = (
  buyerId: string,
  params?: Record<string, unknown>
) => Promise<{ total_purchases: number }>

type PartnerOrdersLoader = (
  partnerId: string,
  params: Record<string, unknown>
) => ReturnType<OrderListLoader>

type RestContext = {
  appBuyerActivityLoader?: BuyerActivityLoader
  appPartnerOrdersLoader?: PartnerOrdersLoader
  buyerActivityLoader?: BuyerActivityLoader
  meOrderLoader?: (
    id: string,
    params?: Record<string, unknown>
  ) => Promise<RestRecord>
  meOrdersLoader?: OrderListLoader
  partnerBuyerActivityLoader?: (key: {
    buyerId: string
    partnerId: string
  }) => Promise<{ total_purchases: number }>
  partnerOrdersLoader?: PartnerOrdersLoader
  sellerOrderLoader?: (id: string) => Promise<RestRecord>
}

// `me/orders` with `details=true`, and `history=true` /
// `identity_verification=true` when selected
const READ_FIELDS = {
  ...restFieldsFor({
    details: true,
    history: true,
    identityVerification: true,
    party: "buyer",
  }),
  CommerceOrderConnectionWithTotalCount: new Set([
    "__typename",
    "edges",
    "nodes",
    "pageInfo",
    "totalCount",
    "totalPages",
  ]),
  CommerceOrderEdge: new Set(["__typename", "cursor", "node"]),
}

const selectsOrderField = (selected: Set<string>, field: string) =>
  ["CommerceBuyOrder", "CommerceOfferOrder", "CommerceOrder"].some((type) =>
    selected.has(`${type}.${field}`)
  )

type OrderConnectionArgs = {
  after?: string
  before?: string
  buyerId?: string
  buyerType?: string
  filters?: string[]
  first?: number
  last?: number
  mode?: string
  participantType?: string
  sellerId?: string
  sellerType?: string
  sort?: string
  state?: string
  states?: string[]
}

const DEFAULT_SORT = "STATE_UPDATED_AT_DESC"
const REST_SORTS = new Set([
  "STATE_EXPIRES_AT_ASC",
  "STATE_EXPIRES_AT_DESC",
  "STATE_UPDATED_AT_ASC",
  "STATE_UPDATED_AT_DESC",
  "UPDATED_AT_ASC",
  "UPDATED_AT_DESC",
])
const reverseSort = (sort: string) =>
  sort.endsWith("_ASC")
    ? sort.replace(/_ASC$/, "_DESC")
    : sort.replace(/_DESC$/, "_ASC")

/**
 * Seller views, cursor pagination, invalid arg combinations and selections of
 * fields REST doesn't map can't be served.
 */
export const canServeOrderConnectionFromRest = (
  args: OrderConnectionArgs,
  context: RestContext,
  info?: GraphQLResolveInfo
) =>
  Boolean(context.meOrdersLoader) &&
  !args.sellerId &&
  args.participantType !== "SELLER" &&
  !args.after &&
  !args.before &&
  !(args.state && args.states) &&
  selectedRestFields(info, READ_FIELDS) !== null

export const orderConnectionFromRest = async ({
  args,
  context,
  fields = READ_FIELDS,
  info,
  load = context.meOrdersLoader!,
  offset = 0,
  params,
}: {
  args: OrderConnectionArgs
  context: RestContext
  fields?: typeof READ_FIELDS
  info: GraphQLResolveInfo
  load?: OrderListLoader
  // Orders skipped by an `after` cursor, a multiple of the page size
  offset?: number
  params: Record<string, unknown>
}) => {
  const { first, last } = args
  const isLast = typeof last === "number" && typeof first !== "number"
  const requested = isLast ? last : first ?? EXCHANGE_MAX_PAGE_SIZE
  const size = Math.max(0, Math.min(requested, EXCHANGE_MAX_PAGE_SIZE))
  const states = args.states ?? (args.state ? [args.state] : undefined)
  const sort = args.sort ?? DEFAULT_SORT
  const selected = selectedRestFields(info, fields) ?? new Set<string>()

  let response
  try {
    response = await load({
      // Opt-in order fields: `display_state`, line item
      // `selected_shipping_quote`…
      details: true,
      ...(selectsOrderField(selected, "orderHistory") ? { history: true } : {}),
      ...(selectsOrderField(selected, "requireIdentityVerification")
        ? { identity_verification: true }
        : {}),
      ...params,
      page: size > 0 ? offset / size + 1 : 1,
      // `last: n` is the first n in the reverse order, reversed back below
      size,
      sort: isLast ? reverseSort(sort) : sort,
      ...(states?.length ? { state: states.join(",") } : {}),
    })
  } catch (error) {
    if (error?.statusCode === 404) return null
    throw error
  }

  const totalCount = parseInt(response.headers?.["x-total-count"] ?? "0", 10)
  const body = (response.body ?? []).filter(Boolean)
  const orders = size === 0 ? [] : isLast ? [...body].reverse() : body
  const hasMore = totalCount > offset + orders.length

  return {
    ...connection(orders.map(orderFromRest), {
      // 1-based position of the first returned order in the full list
      startPosition: isLast
        ? Math.max(totalCount - orders.length, 0) + 1
        : offset + 1,
      hasNextPage: !isLast && hasMore,
      hasPreviousPage: isLast ? hasMore : offset > 0,
    }),
    pageCursors: null,
    totalCount,
    totalPages: size > 0 ? computeTotalPages(totalCount, size, null) : 0,
  }
}

/**
 * `commerceMyOrders` / `Me.orders`. Only Force's payment failure banner uses
 * them, so states, mode, seller, cursors and sorts REST lacks aren't served.
 */
export const myOrdersFromRest = (
  args: OrderConnectionArgs,
  context: RestContext,
  info: GraphQLResolveInfo
) => {
  const filters = args.filters ?? []
  const canServe =
    Boolean(context.meOrdersLoader) &&
    !args.after &&
    !args.before &&
    !args.mode &&
    !args.sellerId &&
    !args.states &&
    filters.every((filter) => filter === "PAYMENT_FAILED") &&
    (!args.sort || REST_SORTS.has(args.sort)) &&
    selectedRestFields(info, READ_FIELDS) !== null
  if (!canServe) return undefined

  return orderConnectionFromRest({
    args,
    context,
    info,
    params: filters.length ? { payment_failed: true } : {},
  })
}

// `partners/:id/orders` only returns these states
const PARTNER_VISIBLE_STATES = new Set([
  "APPROVED",
  "CANCELED",
  "FULFILLED",
  "PROCESSING_APPROVAL",
  "REFUNDED",
  "SUBMITTED",
])

// `myLastOffer` is per user, so seller routes don't return it; it resolves
// to null for the external gallery tool that still selects it
const SELLER_LIST_FIELDS = {
  ...restFieldsFor({
    details: true,
    history: false,
    identityVerification: true,
    myLastOffer: true,
    party: "seller",
  }),
  CommerceOrderConnectionWithTotalCount:
    READ_FIELDS.CommerceOrderConnectionWithTotalCount,
  CommerceOrderEdge: READ_FIELDS.CommerceOrderEdge,
}

// Exchange cursors are base64 positions; undefined when it isn't one
const cursorOffset = (cursor?: string) => {
  if (!cursor) return 0
  const position = Buffer.from(cursor, "base64").toString()
  return /^\d+$/.test(position) ? parseInt(position, 10) : undefined
}

/**
 * `commerceOrders` for a seller from `partners/:id/orders`. Partners only see
 * partner-visible states, so pending, abandoned and in-review orders are
 * dropped even when no states are passed. REST pages by number, so cursors
 * off a page boundary aren't served, nor are buyer filters and sorts REST
 * lacks.
 */
export const sellerOrdersFromRest = (
  args: OrderConnectionArgs & { impulseConversationId?: string },
  context: RestContext,
  info: GraphQLResolveInfo
) => {
  const { sellerId } = args
  const states = args.states ?? (args.state ? [args.state] : [])
  const offset = cursorOffset(args.after)
  const size = Math.min(
    args.first ?? EXCHANGE_MAX_PAGE_SIZE,
    EXCHANGE_MAX_PAGE_SIZE
  )
  // Partner integrations call with an xapp token, so no user loader
  const loader = context.partnerOrdersLoader ?? context.appPartnerOrdersLoader

  const canServe =
    Boolean(loader) &&
    Boolean(sellerId) &&
    !args.before &&
    !args.buyerId &&
    !args.buyerType &&
    !args.mode &&
    !args.sellerType &&
    !(args.state && args.states) &&
    // GraphQL only hides canceled orders that failed review for `states`
    args.state !== "CANCELED" &&
    states.every((state) => PARTNER_VISIBLE_STATES.has(state)) &&
    (!args.sort || REST_SORTS.has(args.sort)) &&
    offset !== undefined &&
    (offset === 0 ||
      (typeof args.last !== "number" && size > 0 && offset % size === 0)) &&
    selectedRestFields(info, SELLER_LIST_FIELDS) !== null
  if (!canServe) return undefined

  return orderConnectionFromRest({
    args,
    context,
    fields: SELLER_LIST_FIELDS,
    info,
    load: (params) => loader!(sellerId!, params),
    offset,
    params: args.impulseConversationId
      ? { impulse_conversation_id: args.impulseConversationId }
      : {},
  })
}

// `myLastOffer` resolves to null, like on the seller list
const SELLER_ORDER_FIELDS = restFieldsFor({
  details: true,
  history: false,
  myLastOffer: true,
  party: "seller",
})

const BUYER_ORDER_FIELDS = restFieldsFor({
  details: true,
  history: false,
  identityVerification: true,
  myLastOffer: true,
  party: "buyer",
})

const nullIfNotFound = (error) => {
  if (error?.statusCode === 404) return null
  throw error
}

// Tries the seller route, then the buyer's. Throws not found when the routes
// that can serve the query 404; undefined when none can (lookups by code,
// unmapped fields, no user).
export const orderByIdFromRest = async (
  args: { code?: string; id?: string },
  context: RestContext,
  info: GraphQLResolveInfo
) => {
  if (!args.id || args.code) return undefined

  let triedRoute = false

  if (context.sellerOrderLoader) {
    if (selectedRestFields(info, SELLER_ORDER_FIELDS)) {
      triedRoute = true
      const order = await context
        .sellerOrderLoader(args.id)
        .catch(nullIfNotFound)
      if (order) return orderFromRest(order)
    }
  }

  if (context.meOrderLoader) {
    const buyerSelected = selectedRestFields(info, BUYER_ORDER_FIELDS)
    if (buyerSelected) {
      triedRoute = true
      const order = await context
        .meOrderLoader(args.id, {
          details: true,
          ...(selectsOrderField(buyerSelected, "requireIdentityVerification")
            ? { identity_verification: true }
            : {}),
        })
        .catch(nullIfNotFound)
      if (order) return orderFromRest(order)
    }
  }

  if (triedRoute) {
    throw new GraphQLError(
      `[metaphysics @ commerce] commerceOrder ${args.id} not found`
    )
  }

  return undefined
}

export const canServeBuyerActivityFromRest = (
  parent: { partnerId?: string },
  context: RestContext
) => Boolean(context.partnerBuyerActivityLoader) && Boolean(parent.partnerId)

/**
 * `partnerId` only authorizes the call: the count covers all sellers, like
 * the GraphQL query without `sellerId`.
 */
export const buyerActivityFromRest = async (
  parent: { partnerId: string; userId: string },
  context: RestContext
) => {
  const { total_purchases } = await context.partnerBuyerActivityLoader!({
    buyerId: parent.userId,
    partnerId: parent.partnerId,
  })
  return { totalPurchases: total_purchases }
}

/**
 * Root `commerceBuyerActivity` from `buyers/:id/activity`, which has the same
 * access rules. Undefined without a loader or when REST 404s.
 */
export const rootBuyerActivityFromRest = async (
  args: { buyerId: string; sellerId?: string },
  context: RestContext
) => {
  // Backend apps (e.g. Impulse) call with an xapp token, so no user loader
  const loader = context.buyerActivityLoader ?? context.appBuyerActivityLoader
  if (!loader) return

  const activity = await loader(
    args.buyerId,
    args.sellerId ? { seller_id: args.sellerId } : {}
  ).catch(nullIfNotFound)
  return activity ? { totalPurchases: activity.total_purchases } : undefined
}
