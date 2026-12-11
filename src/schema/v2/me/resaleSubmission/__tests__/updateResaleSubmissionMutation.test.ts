import gql from "lib/gql"
import { HTTPError } from "lib/HTTPError"
import { runAuthenticatedQuery, runQuery } from "schema/v2/test/utils"
import { ResolverContext } from "types/graphql"

const mutationWith = (input: string) => gql`
  mutation {
    updateResaleSubmission(input: { id: "submission-1", ${input} }) {
      resaleSubmissionOrError {
        __typename
        ... on UpdateResaleSubmissionSuccess {
          resaleSubmission {
            internalID
            priceListed {
              minor
              currencyCode
            }
            packaging
            packer
            courierHandoff
            notes
            hasCertificateOfAuthenticity
            conditionPhotos {
              internalID
            }
            condition {
              value
              displayText
              description
            }
          }
        }
        ... on UpdateResaleSubmissionFailure {
          mutationError {
            type
            message
            statusCode
            fieldErrors {
              name
              message
            }
          }
        }
      }
    }
  }
`

const updatedSubmission = {
  id: "submission-1",
  user_id: "user-42",
  submitted_artwork_id: "artwork-1",
  state: "accepted",
  channel: "marketplace",
  rejection_reasons: [],
  price_currency_code: "USD",
  price_listed_minor: 250050,
  packaging: "framed",
  packer: "courier",
  courier_handoff: "seller_dropoff",
  notes: "Small tear on the verso",
  condition: "very_good",
  certificate_of_authenticity: true,
  missing_requirements: [],
}

let context: Partial<ResolverContext>

beforeEach(() => {
  context = {
    meUpdateResaleSubmissionLoader: jest.fn(() =>
      Promise.resolve(updatedSubmission)
    ),
  }
})

describe("updateResaleSubmission", () => {
  it("sends the price in minor units and the shipping answers to Gravity", async () => {
    await runAuthenticatedQuery(
      mutationWith(
        `priceListed: "2500.50", packaging: FRAMED, packer: COURIER, courierHandoff: SELLER_DROPOFF`
      ),
      context
    )

    expect(
      context.meUpdateResaleSubmissionLoader as jest.Mock
    ).toHaveBeenCalledWith("submission-1", {
      price_listed_minor: 250050,
      packaging: "framed",
      packer: "courier",
      courier_handoff: "seller_dropoff",
    })
  })

  it("sends the notes to Gravity", async () => {
    await runAuthenticatedQuery(
      mutationWith(`notes: "Small tear on the verso"`),
      context
    )

    expect(
      context.meUpdateResaleSubmissionLoader as jest.Mock
    ).toHaveBeenCalledWith("submission-1", { notes: "Small tear on the verso" })
  })

  it("sends an empty string so that Gravity clears the notes", async () => {
    await runAuthenticatedQuery(mutationWith(`notes: ""`), context)

    expect(
      context.meUpdateResaleSubmissionLoader as jest.Mock
    ).toHaveBeenCalledWith("submission-1", { notes: "" })
  })

  it("sends the condition to Gravity", async () => {
    await runAuthenticatedQuery(mutationWith(`condition: VERY_GOOD`), context)

    expect(
      context.meUpdateResaleSubmissionLoader as jest.Mock
    ).toHaveBeenCalledWith("submission-1", { condition: "very_good" })
  })

  it("sends yes for the certificate of authenticity to Gravity", async () => {
    await runAuthenticatedQuery(
      mutationWith(`hasCertificateOfAuthenticity: true`),
      context
    )

    expect(
      context.meUpdateResaleSubmissionLoader as jest.Mock
    ).toHaveBeenCalledWith("submission-1", {
      certificate_of_authenticity: true,
    })
  })

  it("sends no for the certificate of authenticity to Gravity, rather than dropping it", async () => {
    await runAuthenticatedQuery(
      mutationWith(`hasCertificateOfAuthenticity: false`),
      context
    )

    expect(
      context.meUpdateResaleSubmissionLoader as jest.Mock
    ).toHaveBeenCalledWith("submission-1", {
      certificate_of_authenticity: false,
    })
  })

  it("does not send the certificate of authenticity when it is omitted or null", async () => {
    await runAuthenticatedQuery(mutationWith(`packer: SELLER`), context)
    await runAuthenticatedQuery(
      mutationWith(`hasCertificateOfAuthenticity: null, packer: SELLER`),
      context
    )

    const loader = context.meUpdateResaleSubmissionLoader as jest.Mock
    expect(loader).toHaveBeenNthCalledWith(1, "submission-1", {
      packer: "seller",
    })
    expect(loader).toHaveBeenNthCalledWith(2, "submission-1", {
      packer: "seller",
    })
  })

  it("sends the artwork location’s address ID to Gravity", async () => {
    await runAuthenticatedQuery(
      mutationWith(`userAddressID: "address-1"`),
      context
    )

    expect(
      context.meUpdateResaleSubmissionLoader as jest.Mock
    ).toHaveBeenCalledWith("submission-1", { user_address_id: "address-1" })
  })

  it("sends the phone number to Gravity", async () => {
    await runAuthenticatedQuery(
      mutationWith(`phoneNumber: "+1 212 555 0199"`),
      context
    )

    expect(
      context.meUpdateResaleSubmissionLoader as jest.Mock
    ).toHaveBeenCalledWith("submission-1", { phone_number: "+1 212 555 0199" })
  })

  it("only sends the fields that were given", async () => {
    await runAuthenticatedQuery(mutationWith(`packer: SELLER`), context)

    expect(
      context.meUpdateResaleSubmissionLoader as jest.Mock
    ).toHaveBeenCalledWith("submission-1", { packer: "seller" })
  })

  it("does not send fields that are explicitly null", async () => {
    await runAuthenticatedQuery(
      mutationWith(
        `priceListed: null, packaging: null, notes: null, packer: SELLER`
      ),
      context
    )

    expect(
      context.meUpdateResaleSubmissionLoader as jest.Mock
    ).toHaveBeenCalledWith("submission-1", { packer: "seller" })
  })

  it("returns the updated submission", async () => {
    const response = await runAuthenticatedQuery(
      mutationWith(`priceListed: "2500.50"`),
      context
    )

    expect(response.updateResaleSubmission.resaleSubmissionOrError).toEqual({
      __typename: "UpdateResaleSubmissionSuccess",
      resaleSubmission: {
        internalID: "submission-1",
        priceListed: { minor: 250050, currencyCode: "USD" },
        packaging: "FRAMED",
        packer: "COURIER",
        courierHandoff: "SELLER_DROPOFF",
        notes: "Small tear on the verso",
        hasCertificateOfAuthenticity: true,
        conditionPhotos: [],
        condition: {
          value: "VERY_GOOD",
          displayText: "Very good",
          description: null,
        },
      },
    })
  })

  describe("price validation", () => {
    it.each([
      ["a currency symbol", "$2500", /plain number/],
      ["a thousands separator", "2,500", /plain number/],
      ["a negative price", "-5", /plain number/],
      ["text", "free", /plain number/],
      ["too many decimals", "2500.505", /at most 2 decimal places for USD/],
    ])("rejects %s without calling Gravity", async (_label, price, message) => {
      await expect(
        runAuthenticatedQuery(mutationWith(`priceListed: "${price}"`), context)
      ).rejects.toThrow(message)

      expect(
        context.meUpdateResaleSubmissionLoader as jest.Mock
      ).not.toHaveBeenCalled()
    })
  })

  describe("when Gravity rejects the update", () => {
    it("returns field errors from a 400 param_error", async () => {
      context.meUpdateResaleSubmissionLoader = jest.fn(() =>
        Promise.reject(
          new HTTPError("Bad Request", 400, {
            type: "param_error",
            message: "Invalid parameters",
            detail: { price_listed_minor: ["must be greater than 0"] },
          })
        )
      )

      const response = await runAuthenticatedQuery(
        mutationWith(`priceListed: "0"`),
        context
      )

      expect(response.updateResaleSubmission.resaleSubmissionOrError).toEqual({
        __typename: "UpdateResaleSubmissionFailure",
        mutationError: {
          type: "param_error",
          message: "Invalid parameters",
          statusCode: 400,
          fieldErrors: [
            { name: "price_listed_minor", message: "must be greater than 0" },
          ],
        },
      })
    })

    it("returns a failure for a 404", async () => {
      context.meUpdateResaleSubmissionLoader = jest.fn(() =>
        Promise.reject(new HTTPError("Not Found", 404, { error: "Not Found" }))
      )

      const response = await runAuthenticatedQuery(
        mutationWith(`packer: SELLER`),
        context
      )

      expect(response.updateResaleSubmission.resaleSubmissionOrError).toEqual({
        __typename: "UpdateResaleSubmissionFailure",
        mutationError: {
          type: "error",
          message: "Not Found",
          statusCode: 404,
          fieldErrors: null,
        },
      })
    })

    it("rethrows errors that did not come from Gravity", async () => {
      context.meUpdateResaleSubmissionLoader = jest.fn(() =>
        Promise.reject(new Error("socket hang up"))
      )

      await expect(
        runAuthenticatedQuery(mutationWith(`packer: SELLER`), context)
      ).rejects.toThrow("socket hang up")
    })
  })

  describe("externalImageUrls", () => {
    const reloadedSubmission = {
      ...updatedSubmission,
      images: [
        { id: "image-1", image_url: "https://example.com/1.jpg" },
        { id: "image-2", image_url: "https://example.com/2.jpg" },
      ],
    }

    beforeEach(() => {
      context.meCreateResaleSubmissionImageLoader = jest.fn(() =>
        Promise.resolve(updatedSubmission)
      )
      context.meResaleSubmissionLoader = jest.fn(() =>
        Promise.resolve(reloadedSubmission)
      )
    })

    it("adds each photo, then returns the reloaded submission", async () => {
      const response = await runAuthenticatedQuery(
        mutationWith(
          `externalImageUrls: ["https://bucket.s3.amazonaws.com/1.jpg", "https://bucket.s3.amazonaws.com/2.jpg"]`
        ),
        context
      )

      const createImage = context.meCreateResaleSubmissionImageLoader as jest.Mock
      expect(createImage.mock.calls).toEqual([
        [
          "submission-1",
          { image_url: "https://bucket.s3.amazonaws.com/1.jpg" },
        ],
        [
          "submission-1",
          { image_url: "https://bucket.s3.amazonaws.com/2.jpg" },
        ],
      ])
      expect(
        context.meResaleSubmissionLoader as jest.Mock
      ).toHaveBeenCalledWith("submission-1")
      expect(
        response.updateResaleSubmission.resaleSubmissionOrError
      ).toMatchObject({
        __typename: "UpdateResaleSubmissionSuccess",
        resaleSubmission: {
          conditionPhotos: [
            { internalID: "image-1" },
            { internalID: "image-2" },
          ],
        },
      })
    })

    it("skips the update when only photos were given", async () => {
      await runAuthenticatedQuery(
        mutationWith(
          `externalImageUrls: ["https://bucket.s3.amazonaws.com/1.jpg"]`
        ),
        context
      )

      expect(
        context.meUpdateResaleSubmissionLoader as jest.Mock
      ).not.toHaveBeenCalled()
    })

    it("updates the other fields before adding photos", async () => {
      await runAuthenticatedQuery(
        mutationWith(
          `packer: SELLER, externalImageUrls: ["https://bucket.s3.amazonaws.com/1.jpg"]`
        ),
        context
      )

      const update = context.meUpdateResaleSubmissionLoader as jest.Mock
      const createImage = context.meCreateResaleSubmissionImageLoader as jest.Mock
      expect(update).toHaveBeenCalledWith("submission-1", { packer: "seller" })
      expect(update.mock.invocationCallOrder[0]).toBeLessThan(
        createImage.mock.invocationCallOrder[0]
      )
    })

    it("rejects more than 10 photos without calling Gravity", async () => {
      const urls = Array.from(
        { length: 11 },
        (_, i) => `"https://bucket.s3.amazonaws.com/${i}.jpg"`
      )

      await expect(
        runAuthenticatedQuery(
          mutationWith(`externalImageUrls: [${urls.join(", ")}]`),
          context
        )
      ).rejects.toThrow("at most 10 condition photos")

      expect(
        context.meCreateResaleSubmissionImageLoader as jest.Mock
      ).not.toHaveBeenCalled()
    })

    it("returns a failure when Gravity rejects a photo", async () => {
      context.meCreateResaleSubmissionImageLoader = jest.fn(() =>
        Promise.reject(
          new HTTPError("Bad Request", 400, {
            type: "param_error",
            message: "Submission already has 10 images",
          })
        )
      )

      const response = await runAuthenticatedQuery(
        mutationWith(
          `externalImageUrls: ["https://bucket.s3.amazonaws.com/1.jpg"]`
        ),
        context
      )

      expect(response.updateResaleSubmission.resaleSubmissionOrError).toEqual({
        __typename: "UpdateResaleSubmissionFailure",
        mutationError: {
          type: "param_error",
          message: "Submission already has 10 images",
          statusCode: 400,
          fieldErrors: null,
        },
      })
      expect(
        context.meResaleSubmissionLoader as jest.Mock
      ).not.toHaveBeenCalled()
    })
  })

  it("throws when signed out", async () => {
    await expect(runQuery(mutationWith(`packer: SELLER`), {})).rejects.toThrow(
      "You need to be signed in to perform this action"
    )
  })
})
