import { graphql } from "graphql"
import { schema } from "../../schema"

describe("Query.exchangeRates", () => {
  it("converts the Gravity rates map to a list", async () => {
    const exchangeRatesLoader = jest
      .fn()
      .mockResolvedValue({ USD: 1.0, EUR: 0.87 })

    const { data, errors } = await graphql({
      schema,
      source: `{ artsy_exchangeRates { currencyCode rate } }`,
      contextValue: { exchangeRatesLoader },
    })

    expect(errors).toBeUndefined()
    expect(data).toEqual({
      artsy_exchangeRates: [
        { currencyCode: "USD", rate: 1.0 },
        { currencyCode: "EUR", rate: 0.87 },
      ],
    })
  })
})
