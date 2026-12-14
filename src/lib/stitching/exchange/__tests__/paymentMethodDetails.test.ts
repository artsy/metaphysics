import gql from "lib/gql"
import { runQuery } from "schema/v2/test/utils"
import { ResolverContext } from "types/graphql"

const restOrder = (overrides: Record<string, unknown> = {}) => ({
  id: "order-id",
  mode: "buy",
  state: "submitted",
  currency_code: "USD",
  line_items: [],
  ...overrides,
})

describe("paymentMethodDetails", () => {
  const creditCard = {
    last_digits: "5309",
    brand: "American Express",
  }

  const bankAccount = {
    last4: "4242",
    bank_name: "1st National",
    account_holder_name: "Joe Pennies",
  }

  const creditCardLoader = jest.fn(() => Promise.resolve(creditCard))
  const bankAccountLoader = jest.fn(() => Promise.resolve(bankAccount))

  const meOrderLoader = jest.fn()

  const context: Partial<ResolverContext> = {
    creditCardLoader,
    bankAccountLoader,
    meOrderLoader,
  }
  const query = gql`
    query {
      commerceOrder(id: "order-id") {
        paymentMethodDetails {
          __typename
          ... on CreditCard {
            lastDigits
            brand
          }
          ... on BankAccount {
            last4
            bankName
            accountHolderName
          }
          ... on WireTransfer {
            isManualPayment
          }
        }
      }
    }
  `

  it("returns the credit card object when the payment method is a credit card", async () => {
    meOrderLoader.mockResolvedValueOnce(
      restOrder({ payment_method: "credit card", credit_card_id: "asdf" })
    )
    const result = await runQuery(query, context)

    expect(result.commerceOrder.paymentMethodDetails.brand).toEqual(
      "American Express"
    )
    expect(result.commerceOrder.paymentMethodDetails.lastDigits).toEqual("5309")
    expect(result.commerceOrder.paymentMethodDetails.__typename).toEqual(
      "CreditCard"
    )
  })

  it("returns the bank account object when the payment method is a us_bank_account", async () => {
    meOrderLoader.mockResolvedValueOnce(
      restOrder({
        payment_method: "us bank account",
        bank_account_id: "1234",
      })
    )
    const result = await runQuery(query, context)

    expect(result.commerceOrder.paymentMethodDetails.bankName).toEqual(
      "1st National"
    )
    expect(result.commerceOrder.paymentMethodDetails.last4).toEqual("4242")
    expect(result.commerceOrder.paymentMethodDetails.accountHolderName).toEqual(
      "Joe Pennies"
    )
    expect(result.commerceOrder.paymentMethodDetails.__typename).toEqual(
      "BankAccount"
    )
  })

  it("returns the sepa debit object when the payment method is a sepa_debit", async () => {
    meOrderLoader.mockResolvedValueOnce(
      restOrder({
        payment_method: "sepa debit",
        bank_account_id: "1234",
      })
    )
    const result = await runQuery(query, context)

    expect(result.commerceOrder.paymentMethodDetails.bankName).toEqual(
      "1st National"
    )
    expect(result.commerceOrder.paymentMethodDetails.last4).toEqual("4242")
    expect(result.commerceOrder.paymentMethodDetails.accountHolderName).toEqual(
      "Joe Pennies"
    )
    expect(result.commerceOrder.paymentMethodDetails.__typename).toEqual(
      "BankAccount"
    )
  })

  it("returns the generic wire transfer type when the payment method is a wire_transfer", async () => {
    meOrderLoader.mockResolvedValueOnce(
      restOrder({ payment_method: "wire transfer" })
    )
    const result = await runQuery(query, context)

    expect(result.commerceOrder.paymentMethodDetails.isManualPayment).toBe(true)
    expect(result.commerceOrder.paymentMethodDetails.__typename).toEqual(
      "WireTransfer"
    )
  })
})
