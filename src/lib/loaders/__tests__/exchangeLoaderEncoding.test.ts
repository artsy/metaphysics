import { exchangeLoaders } from "lib/loaders/loaders_with_authentication/exchange"
import { exchangeLoadersWithAppToken } from "lib/loaders/loaders_without_authentication/exchange"
import exchange from "lib/apis/exchange"
import gravity from "lib/apis/gravity"

jest.mock("lib/apis/exchange", () => jest.fn())
jest.mock("lib/apis/gravity", () => jest.fn())

describe("Exchange loaders path encoding", () => {
  const buildAuthenticatedLoaders = () => {
    ;(gravity as jest.Mock).mockResolvedValue({ body: { token: "token" } })
    ;(exchange as jest.Mock)
      .mockReset()
      .mockResolvedValue({ body: {}, headers: {} })
    return exchangeLoaders("access-token", {}) as any
  }

  const buildAppTokenLoaders = () => {
    ;(gravity as jest.Mock).mockResolvedValue({ body: { token: "token" } })
    ;(exchange as jest.Mock)
      .mockReset()
      .mockResolvedValue({ body: {}, headers: {} })
    return exchangeLoadersWithAppToken({ appToken: "app-token" }) as any
  }

  const requestedPath = () => (exchange as jest.Mock).mock.calls[0][0]

  it.each([
    [
      "partnerOrdersLoader",
      (loaders) => loaders.partnerOrdersLoader("p/1 2"),
      "partners/p%2F1%202/orders?",
    ],
    [
      "buyerActivityLoader",
      (loaders) => loaders.buyerActivityLoader("b/1 2"),
      "buyers/b%2F1%202/activity?",
    ],
    [
      "partnerBuyerActivityLoader",
      (loaders) =>
        loaders.partnerBuyerActivityLoader({
          partnerId: "p/1",
          buyerId: "b 2",
        }),
      "partners/p%2F1/buyers/b%202/activity?",
    ],
    [
      "buyerOrderActionLoader",
      (loaders) =>
        loaders.buyerOrderActionLoader({
          orderId: "o/1 2",
          action: "fix_failed_payment",
        }),
      "buyer/orders/o%2F1%202/fix_failed_payment?",
    ],
    [
      "sellerOrderLoader",
      (loaders) => loaders.sellerOrderLoader("o/1 2"),
      "seller/orders/o%2F1%202?",
    ],
    [
      "partnerOrderLoader",
      (loaders) =>
        loaders.partnerOrderLoader({
          partnerId: "p/1",
          orderId: "o 2",
        }),
      "partners/p%2F1/orders/o%202?",
    ],
  ])("encodes path ids once in %s", async (_name, call, expectedPath) => {
    const loaders = buildAuthenticatedLoaders()

    await call(loaders)

    expect(requestedPath()).toBe(expectedPath)
  })

  it("encodes path ids once in appBuyerActivityLoader", async () => {
    const loaders = buildAppTokenLoaders()

    await loaders.appBuyerActivityLoader("b/1 2")

    expect(requestedPath()).toBe("buyers/b%2F1%202/activity?")
  })

  it("encodes path ids once in appPartnerOrdersLoader", async () => {
    const loaders = buildAppTokenLoaders()

    await loaders.appPartnerOrdersLoader("p/1 2")

    expect(requestedPath()).toBe("partners/p%2F1%202/orders?")
  })
})
