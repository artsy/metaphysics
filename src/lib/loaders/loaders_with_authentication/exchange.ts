import factories from "../api"
import config from "config"

const { EXCHANGE_APP_ID } = config

export const exchangeLoaders = (accessToken, opts) => {
  const {
    gravityLoaderWithAuthenticationFactory,
    exchangeLoaderWithAuthenticationFactory,
  } = factories(opts)

  const gravityAccessTokenLoader = () => Promise.resolve(accessToken)

  const gravityLoader = gravityLoaderWithAuthenticationFactory(
    gravityAccessTokenLoader
  )

  // This generates a token with a lifetime of 1 minute, which should be plenty of time to fulfill a full query.
  const exchangeTokenLoader: () => Promise<{ token: string }> = gravityLoader(
    "me/token",
    { client_application_id: EXCHANGE_APP_ID },
    { method: "POST" }
  )

  const exchangeAccessTokenLoader = () =>
    exchangeTokenLoader().then(({ token }) => token)

  const exchangeLoader = exchangeLoaderWithAuthenticationFactory(
    exchangeAccessTokenLoader
  )

  const meOrderLoader = exchangeLoader((id) => `me/orders/${id}`)

  const meOrdersLoader = exchangeLoader("me/orders", {}, { headers: true })

  const meOrderCreateLoader = exchangeLoader(
    "me/orders",
    {},
    {
      method: "POST",
      // Same client headers as the Exchange GraphQL link
      forwardRequestIDs: true,
    }
  )

  const meOrderUpdateLoader = exchangeLoader(
    (id) => `me/orders/${id}`,
    {},
    {
      method: "PUT",
    }
  )

  const meOrderUpdateShippingAddressLoader = exchangeLoader(
    (id) => `me/orders/${id}/shipping_address`,
    {},
    {
      method: "PUT",
    }
  )

  const meOrderSetFulfillmentOptionLoader = exchangeLoader(
    (id) => `me/orders/${id}/fulfillment_option`,
    {},
    {
      method: "PUT",
    }
  )

  const meOrderUnsetFulfillmentOptionLoader = exchangeLoader(
    (id) => `me/orders/${id}/unset_fulfillment_option`,
    {},
    {
      method: "PUT",
    }
  )

  const meOrderSetPaymentLoader = exchangeLoader(
    (id) => `me/orders/${id}/payment`,
    {},
    {
      method: "PUT",
    }
  )

  const meOrderUnsetPaymentMethodLoader = exchangeLoader(
    (id) => `me/orders/${id}/unset_payment_method`,
    {},
    {
      method: "PUT",
    }
  )

  const meOrderSubmitLoader = exchangeLoader(
    (id) => `me/orders/${id}/submit`,
    {},
    {
      method: "POST",
    }
  )

  const meOfferCreateLoader = exchangeLoader<any, { orderID: string }>(
    ({ orderID }) => `me/orders/${orderID}/offers`,
    {},
    {
      method: "POST",
    }
  )

  const meOfferUpdateLoader = exchangeLoader<
    any,
    { orderID: string; offerID: string }
  >(
    ({ orderID, offerID }) => `me/orders/${orderID}/offers/${offerID}`,
    {},
    {
      method: "PUT",
    }
  )

  const meOfferAcceptLoader = exchangeLoader<
    any,
    { orderID: string; offerID: string }
  >(
    ({ orderID, offerID }) => `me/orders/${orderID}/offers/${offerID}/accept`,
    {},
    {
      method: "POST",
    }
  )

  const meOfferRejectLoader = exchangeLoader<
    any,
    { orderID: string; offerID: string }
  >(
    ({ orderID, offerID }) => `me/orders/${orderID}/offers/${offerID}/reject`,
    {},
    {
      method: "POST",
    }
  )

  const meOfferSubmitLoader = exchangeLoader<
    any,
    { orderID: string; offerID: string }
  >(
    ({ orderID, offerID }) => `me/orders/${orderID}/offers/${offerID}/submit`,
    {},
    {
      method: "POST",
    }
  )

  const meOrderBankAccountBalanceCheckLoader = exchangeLoader(
    (id) => `me/orders/${id}/bank_account_balance_check`
  )

  const stripeConfirmationTokenLoader = exchangeLoader(
    (id) => `stripe_confirmation_tokens/${id}`
  )

  const partnerOrdersLoader = exchangeLoader(
    (partnerId: string) => `partners/${encodeURIComponent(partnerId)}/orders`,
    {},
    { headers: true }
  )

  const buyerActivityLoader = exchangeLoader(
    (buyerId: string) => `buyers/${encodeURIComponent(buyerId)}/activity`
  )

  const partnerBuyerActivityLoader = exchangeLoader<
    any,
    { partnerId: string; buyerId: string }
  >(
    ({ partnerId, buyerId }) =>
      `partners/${encodeURIComponent(partnerId)}/buyers/${encodeURIComponent(
        buyerId
      )}/activity`
  )

  // Offer-keyed buyer actions (counter, submit, accept, reject), like the
  // seller routes below: the stitched buyer mutations only get an offer id
  const buyerOfferActionLoader = exchangeLoader<
    any,
    { offerId: string; action: string }
  >(
    ({ offerId, action }) =>
      `buyer/offers/${encodeURIComponent(offerId)}/${action}`,
    {},
    {
      method: "POST",
      // Same client headers as the Exchange GraphQL link
      forwardRequestIDs: true,
    }
  )

  // Order-keyed buyer actions (fix_failed_payment)
  const buyerOrderActionLoader = exchangeLoader<
    any,
    { orderId: string; action: string }
  >(
    ({ orderId, action }) =>
      `buyer/orders/${encodeURIComponent(orderId)}/${action}`,
    {},
    {
      method: "POST",
      // Same client headers as the Exchange GraphQL link
      forwardRequestIDs: true,
    }
  )

  const sellerOfferActionLoader = exchangeLoader<
    any,
    { offerId: string; action: string }
  >(
    ({ offerId, action }) =>
      `seller/offers/${encodeURIComponent(offerId)}/${action}`,
    {},
    {
      method: "POST",
      // Same client headers as the Exchange GraphQL link
      forwardRequestIDs: true,
    }
  )

  const sellerOrderActionLoader = exchangeLoader<
    any,
    { orderId: string; action: string }
  >(
    ({ orderId, action }) =>
      `seller/orders/${encodeURIComponent(orderId)}/${action}`,
    {},
    {
      method: "POST",
      // Same client headers as the Exchange GraphQL link
      forwardRequestIDs: true,
    }
  )

  const sellerOrderLoader = exchangeLoader(
    (orderId: string) => `seller/orders/${encodeURIComponent(orderId)}`
  )

  const partnerOrderLoader = exchangeLoader<
    any,
    { partnerId: string; orderId: string }
  >(
    ({ partnerId, orderId }) =>
      `partners/${encodeURIComponent(partnerId)}/orders/${encodeURIComponent(
        orderId
      )}`
  )

  return {
    buyerOfferActionLoader,
    buyerOrderActionLoader,
    exchangeTokenLoader,
    meOrderBankAccountBalanceCheckLoader,
    meOrderCreateLoader,
    meOrderLoader,
    meOrdersLoader,
    meOrderUpdateLoader,
    meOrderUpdateShippingAddressLoader,
    meOrderSetFulfillmentOptionLoader,
    meOrderSetPaymentLoader,
    meOrderSubmitLoader,
    meOrderUnsetFulfillmentOptionLoader,
    meOrderUnsetPaymentMethodLoader,
    meOfferCreateLoader,
    meOfferUpdateLoader,
    meOfferAcceptLoader,
    meOfferRejectLoader,
    meOfferSubmitLoader,
    stripeConfirmationTokenLoader,
    buyerActivityLoader,
    partnerBuyerActivityLoader,
    partnerOrdersLoader,
    partnerOrderLoader,
    sellerOfferActionLoader,
    sellerOrderActionLoader,
    sellerOrderLoader,
  }
}
