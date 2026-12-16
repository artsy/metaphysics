import factories from "../api"
import config from "config"
import gravity from "lib/apis/gravity"

const { EXCHANGE_APP_ID } = config

/**
 * Exchange loaders for apps calling with an xapp token (e.g. Impulse, partner
 * integrations), swapped for an Exchange-scoped token via Gravity.
 */
export const exchangeLoadersWithAppToken = (opts) => {
  const { appToken } = opts

  const exchangeAppTokenLoader = async () => {
    const response = await gravity(
      `token/exchange?client_application_id=${EXCHANGE_APP_ID}`,
      null,
      { method: "POST", appToken, requestIDs: opts.requestIDs }
    )
    return response.body.token
  }

  const { exchangeLoaderWithAuthenticationFactory } = factories(opts)
  const exchangeLoader = exchangeLoaderWithAuthenticationFactory(
    exchangeAppTokenLoader
  )

  return {
    appBuyerActivityLoader: appToken
      ? exchangeLoader((buyerId: string) => `buyers/${buyerId}/activity`)
      : undefined,
    appPartnerOrdersLoader: appToken
      ? exchangeLoader(
          (partnerId: string) => `partners/${partnerId}/orders`,
          {},
          { headers: true }
        )
      : undefined,
  }
}
