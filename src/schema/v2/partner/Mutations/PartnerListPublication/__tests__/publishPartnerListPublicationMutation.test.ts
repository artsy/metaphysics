import gql from "lib/gql"
import { runAuthenticatedQuery } from "schema/v2/test/utils"

describe("PublishPartnerListPublicationMutation", () => {
  const mutation = gql`
    mutation {
      publishPartnerListPublication(
        input: {
          partnerListID: "list-abc"
          description: "For Anna"
          applyBrand: true
          artworkFieldVisibility: { artistName: true, artworkTitle: false }
        }
      ) {
        partnerListPublicationOrError {
          __typename
          ... on PublishPartnerListPublicationSuccess {
            partnerListPublication {
              internalID
              published
              description
              applyBrand
              passcodeProtected
            }
          }
          ... on PublishPartnerListPublicationFailure {
            mutationError {
              message
            }
          }
        }
      }
    }
  `

  it("publishes a partner list publication", async () => {
    const context = {
      publishPartnerListPublicationLoader: jest.fn().mockResolvedValue({
        id: "pub-1",
        partner_list_id: "list-abc",
        published: true,
        description: "For Anna",
        apply_brand: true,
        passcode_protected: false,
      }),
    }

    const result = await runAuthenticatedQuery(mutation, context)

    expect(context.publishPartnerListPublicationLoader).toHaveBeenCalledWith(
      "list-abc",
      {
        description: "For Anna",
        apply_brand: true,
        artwork_field_visibility: {
          artist_name: true,
          artwork_title: false,
        },
      }
    )

    expect(result).toEqual({
      publishPartnerListPublication: {
        partnerListPublicationOrError: {
          __typename: "PublishPartnerListPublicationSuccess",
          partnerListPublication: {
            internalID: "pub-1",
            published: true,
            description: "For Anna",
            applyBrand: true,
            passcodeProtected: false,
          },
        },
      },
    })
  })

  it("returns a mutation error on failure", async () => {
    const context = {
      publishPartnerListPublicationLoader: jest.fn().mockRejectedValue({
        body: { error: "Only private_viewing_room lists can be published" },
      }),
    }

    const result = await runAuthenticatedQuery(mutation, context)

    expect(result).toEqual({
      publishPartnerListPublication: {
        partnerListPublicationOrError: {
          __typename: "PublishPartnerListPublicationFailure",
          mutationError: {
            message: "Only private_viewing_room lists can be published",
          },
        },
      },
    })
  })

  it("throws when not authenticated", async () => {
    await expect(
      runAuthenticatedQuery(mutation, {
        publishPartnerListPublicationLoader: undefined,
      })
    ).rejects.toThrow("You need to be signed in to perform this action")
  })

  it("sets a passcode", async () => {
    const withPasscode = gql`
      mutation {
        publishPartnerListPublication(
          input: { partnerListID: "list-abc", passcode: "letmein" }
        ) {
          partnerListPublicationOrError {
            __typename
            ... on PublishPartnerListPublicationSuccess {
              partnerListPublication {
                passcodeProtected
                passcode
              }
            }
          }
        }
      }
    `
    const context = {
      publishPartnerListPublicationLoader: jest.fn().mockResolvedValue({
        id: "pub-1",
        passcode_protected: true,
        passcode: "letmein",
      }),
    }

    const result = await runAuthenticatedQuery(withPasscode, context)

    expect(
      context.publishPartnerListPublicationLoader
    ).toHaveBeenCalledWith("list-abc", { passcode: "letmein" })
    expect(
      result.publishPartnerListPublication.partnerListPublicationOrError
        .partnerListPublication.passcodeProtected
    ).toBe(true)
    expect(
      result.publishPartnerListPublication.partnerListPublicationOrError
        .partnerListPublication.passcode
    ).toBe("letmein")
  })

  it("passes an empty string through when clearing a passcode", async () => {
    // Regression guard: `passcode: ""` must reach the loader as "" (not be
    // dropped), since that's what signals "clear the passcode" — the query
    // string round trip further down in lib/apis/fetch.ts is what turns it
    // into a `null` on the wire, which is out of scope for this mutation to
    // guard against; this test only proves the mutation itself forwards it.
    const clearPasscode = gql`
      mutation {
        publishPartnerListPublication(
          input: { partnerListID: "list-abc", passcode: "" }
        ) {
          partnerListPublicationOrError {
            __typename
            ... on PublishPartnerListPublicationSuccess {
              partnerListPublication {
                passcodeProtected
              }
            }
          }
        }
      }
    `
    const context = {
      publishPartnerListPublicationLoader: jest.fn().mockResolvedValue({
        id: "pub-1",
        passcode_protected: false,
      }),
    }

    await runAuthenticatedQuery(clearPasscode, context)

    expect(
      context.publishPartnerListPublicationLoader
    ).toHaveBeenCalledWith("list-abc", { passcode: "" })
  })

  it("sets heading and showGalleryName", async () => {
    const withHeadingAndGalleryName = gql`
      mutation {
        publishPartnerListPublication(
          input: {
            partnerListID: "list-abc"
            heading: "For Anna"
            showGalleryName: false
          }
        ) {
          partnerListPublicationOrError {
            ... on PublishPartnerListPublicationSuccess {
              partnerListPublication {
                heading
                showGalleryName
              }
            }
          }
        }
      }
    `
    const context = {
      publishPartnerListPublicationLoader: jest.fn().mockResolvedValue({
        id: "pub-1",
        heading: "For Anna",
        show_gallery_name: false,
      }),
    }

    const result = await runAuthenticatedQuery(
      withHeadingAndGalleryName,
      context
    )

    expect(context.publishPartnerListPublicationLoader).toHaveBeenCalledWith(
      "list-abc",
      {
        heading: "For Anna",
        show_gallery_name: false,
      }
    )
    expect(
      result.publishPartnerListPublication.partnerListPublicationOrError
        .partnerListPublication
    ).toEqual({ heading: "For Anna", showGalleryName: false })
  })

  it("sets curatorialText, keeping its paragraph breaks", async () => {
    const withCuratorialText = gql`
      mutation {
        publishPartnerListPublication(
          input: {
            partnerListID: "list-abc"
            curatorialText: "First paragraph.\\n\\nSecond paragraph."
          }
        ) {
          partnerListPublicationOrError {
            ... on PublishPartnerListPublicationSuccess {
              partnerListPublication {
                curatorialText
              }
            }
          }
        }
      }
    `
    const context = {
      publishPartnerListPublicationLoader: jest.fn().mockResolvedValue({
        id: "pub-1",
        curatorial_text: "First paragraph.\n\nSecond paragraph.",
      }),
    }

    const result = await runAuthenticatedQuery(withCuratorialText, context)

    expect(context.publishPartnerListPublicationLoader).toHaveBeenCalledWith(
      "list-abc",
      {
        curatorial_text: "First paragraph.\n\nSecond paragraph.",
      }
    )
    expect(
      result.publishPartnerListPublication.partnerListPublicationOrError
        .partnerListPublication
    ).toEqual({ curatorialText: "First paragraph.\n\nSecond paragraph." })
  })

  it("sends the layout to Gravity in its stored form and returns it", async () => {
    const withLayout = gql`
      mutation {
        publishPartnerListPublication(
          input: {
            partnerListID: "list-abc"
            heroStyle: FULL_IMAGE
            textAlignment: CENTER
            artworkLayout: MASONRY
            artworkColumns: 4
          }
        ) {
          partnerListPublicationOrError {
            ... on PublishPartnerListPublicationSuccess {
              partnerListPublication {
                heroStyle
                textAlignment
                artworkLayout
                artworkColumns
              }
            }
          }
        }
      }
    `
    const context = {
      publishPartnerListPublicationLoader: jest.fn().mockResolvedValue({
        id: "pub-1",
        hero_style: "full_image",
        text_alignment: "center",
        artwork_layout: "masonry",
        artwork_columns: 4,
      }),
    }

    const result = await runAuthenticatedQuery(withLayout, context)

    expect(context.publishPartnerListPublicationLoader).toHaveBeenCalledWith(
      "list-abc",
      {
        hero_style: "full_image",
        text_alignment: "center",
        artwork_layout: "masonry",
        artwork_columns: 4,
      }
    )
    expect(
      result.publishPartnerListPublication.partnerListPublicationOrError
        .partnerListPublication
    ).toEqual({
      heroStyle: "FULL_IMAGE",
      textAlignment: "CENTER",
      artworkLayout: "MASONRY",
      artworkColumns: 4,
    })
  })

  it("sends the subtitle to Gravity and returns it", async () => {
    const withSubtitle = gql`
      mutation {
        publishPartnerListPublication(
          input: { partnerListID: "list-abc", subtitle: "Recent paintings" }
        ) {
          partnerListPublicationOrError {
            ... on PublishPartnerListPublicationSuccess {
              partnerListPublication {
                subtitle
              }
            }
          }
        }
      }
    `
    const context = {
      publishPartnerListPublicationLoader: jest
        .fn()
        .mockResolvedValue({ id: "pub-1", subtitle: "Recent paintings" }),
    }

    const result = await runAuthenticatedQuery(withSubtitle, context)

    expect(
      context.publishPartnerListPublicationLoader
    ).toHaveBeenCalledWith("list-abc", { subtitle: "Recent paintings" })
    expect(
      result.publishPartnerListPublication.partnerListPublicationOrError
        .partnerListPublication
    ).toEqual({ subtitle: "Recent paintings" })
  })

  it("sends the room's internal name to Gravity and returns it", async () => {
    const withName = gql`
      mutation {
        publishPartnerListPublication(
          input: { partnerListID: "list-abc", name: "Opening night" }
        ) {
          partnerListPublicationOrError {
            ... on PublishPartnerListPublicationSuccess {
              partnerListPublication {
                name
              }
            }
          }
        }
      }
    `
    const context = {
      publishPartnerListPublicationLoader: jest
        .fn()
        .mockResolvedValue({ id: "pub-1", name: "Opening night" }),
    }

    const result = await runAuthenticatedQuery(withName, context)

    expect(
      context.publishPartnerListPublicationLoader
    ).toHaveBeenCalledWith("list-abc", { name: "Opening night" })
    expect(
      result.publishPartnerListPublication.partnerListPublicationOrError
        .partnerListPublication
    ).toEqual({ name: "Opening night" })
  })

  it("sends each element's alignment to Gravity and returns them", async () => {
    const withAlignments = gql`
      mutation {
        publishPartnerListPublication(
          input: {
            partnerListID: "list-abc"
            elementAlignments: {
              galleryName: LEFT
              heading: CENTER
              curatorialText: RIGHT
            }
          }
        ) {
          partnerListPublicationOrError {
            ... on PublishPartnerListPublicationSuccess {
              partnerListPublication {
                elementAlignments {
                  galleryName
                  heading
                  subtitle
                  curatorialText
                }
              }
            }
          }
        }
      }
    `
    const context = {
      publishPartnerListPublicationLoader: jest.fn().mockResolvedValue({
        id: "pub-1",
        element_alignments: {
          gallery_name: "left",
          heading: "center",
          curatorial_text: "right",
        },
      }),
    }

    const result = await runAuthenticatedQuery(withAlignments, context)

    expect(context.publishPartnerListPublicationLoader).toHaveBeenCalledWith(
      "list-abc",
      {
        element_alignments: {
          gallery_name: "left",
          heading: "center",
          curatorial_text: "right",
        },
      }
    )
    expect(
      result.publishPartnerListPublication.partnerListPublicationOrError
        .partnerListPublication
    ).toEqual({
      elementAlignments: {
        galleryName: "LEFT",
        heading: "CENTER",
        subtitle: null,
        curatorialText: "RIGHT",
      },
    })
  })

  it("sends showLogo to Gravity and returns it", async () => {
    const withLogo = gql`
      mutation {
        publishPartnerListPublication(
          input: {
            partnerListID: "list-abc"
            showLogo: true
            showGalleryName: true
          }
        ) {
          partnerListPublicationOrError {
            ... on PublishPartnerListPublicationSuccess {
              partnerListPublication {
                showLogo
                showGalleryName
              }
            }
          }
        }
      }
    `
    const context = {
      publishPartnerListPublicationLoader: jest.fn().mockResolvedValue({
        id: "pub-1",
        show_logo: true,
        show_gallery_name: true,
      }),
    }

    const result = await runAuthenticatedQuery(withLogo, context)

    expect(context.publishPartnerListPublicationLoader).toHaveBeenCalledWith(
      "list-abc",
      {
        show_logo: true,
        show_gallery_name: true,
      }
    )
    expect(
      result.publishPartnerListPublication.partnerListPublicationOrError
        .partnerListPublication
    ).toEqual({ showLogo: true, showGalleryName: true })
  })

  it("accepts location and certificateOfAuthenticity visibility keys", async () => {
    const withNewVisibilityKeys = gql`
      mutation {
        publishPartnerListPublication(
          input: {
            partnerListID: "list-abc"
            artworkFieldVisibility: {
              location: true
              certificateOfAuthenticity: true
            }
          }
        ) {
          partnerListPublicationOrError {
            ... on PublishPartnerListPublicationSuccess {
              partnerListPublication {
                artworkFieldVisibility {
                  location
                  certificateOfAuthenticity
                }
              }
            }
          }
        }
      }
    `
    const context = {
      publishPartnerListPublicationLoader: jest.fn().mockResolvedValue({
        id: "pub-1",
        artwork_field_visibility: {
          location: true,
          certificate_of_authenticity: true,
        },
      }),
    }

    const result = await runAuthenticatedQuery(withNewVisibilityKeys, context)

    expect(context.publishPartnerListPublicationLoader).toHaveBeenCalledWith(
      "list-abc",
      {
        artwork_field_visibility: {
          location: true,
          certificate_of_authenticity: true,
        },
      }
    )
    expect(
      result.publishPartnerListPublication.partnerListPublicationOrError
        .partnerListPublication.artworkFieldVisibility
    ).toEqual({ location: true, certificateOfAuthenticity: true })
  })

  it("accepts the 4 per-edition-set visibility keys (Gravity PR #20428)", async () => {
    const withEditionVisibilityKeys = gql`
      mutation {
        publishPartnerListPublication(
          input: {
            partnerListID: "list-abc"
            artworkFieldVisibility: {
              editionPrice: true
              editionAvailability: true
              editionSize: false
              editionInventoryCount: false
            }
          }
        ) {
          partnerListPublicationOrError {
            ... on PublishPartnerListPublicationSuccess {
              partnerListPublication {
                artworkFieldVisibility {
                  editionPrice
                  editionAvailability
                  editionSize
                  editionInventoryCount
                }
              }
            }
          }
        }
      }
    `
    const context = {
      publishPartnerListPublicationLoader: jest.fn().mockResolvedValue({
        id: "pub-1",
        artwork_field_visibility: {
          edition_price: true,
          edition_availability: true,
          edition_size: false,
          edition_inventory_count: false,
        },
      }),
    }

    const result = await runAuthenticatedQuery(
      withEditionVisibilityKeys,
      context
    )

    expect(context.publishPartnerListPublicationLoader).toHaveBeenCalledWith(
      "list-abc",
      {
        artwork_field_visibility: {
          edition_price: true,
          edition_availability: true,
          edition_size: false,
          edition_inventory_count: false,
        },
      }
    )
    expect(
      result.publishPartnerListPublication.partnerListPublicationOrError
        .partnerListPublication.artworkFieldVisibility
    ).toEqual({
      editionPrice: true,
      editionAvailability: true,
      editionSize: false,
      editionInventoryCount: false,
    })
  })

  it("omits artwork_field_visibility entirely when not provided", async () => {
    const withoutVisibility = gql`
      mutation {
        publishPartnerListPublication(input: { partnerListID: "list-abc" }) {
          partnerListPublicationOrError {
            __typename
          }
        }
      }
    `
    const context = {
      publishPartnerListPublicationLoader: jest
        .fn()
        .mockResolvedValue({ id: "pub-1" }),
    }

    await runAuthenticatedQuery(withoutVisibility, context)

    expect(context.publishPartnerListPublicationLoader).toHaveBeenCalledWith(
      "list-abc",
      {}
    )
  })

  it("reads artworkFieldVisibility back as typed booleans, casting stored string values", async () => {
    const readVisibility = gql`
      mutation {
        publishPartnerListPublication(
          input: {
            partnerListID: "list-abc"
            artworkFieldVisibility: { artistName: true, artworkTitle: false }
          }
        ) {
          partnerListPublicationOrError {
            ... on PublishPartnerListPublicationSuccess {
              partnerListPublication {
                artworkFieldVisibility {
                  artistName
                  artworkTitle
                  price
                }
              }
            }
          }
        }
      }
    `
    const context = {
      publishPartnerListPublicationLoader: jest.fn().mockResolvedValue({
        id: "pub-1",
        // Gravity may store either real booleans or the literal strings
        // "true"/"false" (untyped Grape Hash param) — both must cast right.
        artwork_field_visibility: {
          artist_name: true,
          artwork_title: "false",
        },
      }),
    }

    const result = await runAuthenticatedQuery(readVisibility, context)

    expect(
      result.publishPartnerListPublication.partnerListPublicationOrError
        .partnerListPublication.artworkFieldVisibility
    ).toEqual({
      artistName: true,
      artworkTitle: false,
      price: null,
    })
  })

  describe("with a publicationID", () => {
    const updateMutation = gql`
      mutation {
        publishPartnerListPublication(
          input: {
            partnerListID: "list-abc"
            publicationID: "pub-2"
            heading: "For Ben, updated"
          }
        ) {
          partnerListPublicationOrError {
            __typename
            ... on PublishPartnerListPublicationSuccess {
              partnerListPublication {
                internalID
                heading
              }
            }
          }
        }
      }
    `

    it("updates that room instead of the list's first one", async () => {
      const context = {
        publishPartnerListPublicationLoader: jest.fn(),
        updatePartnerListPublicationByIDLoader: jest.fn().mockResolvedValue({
          id: "pub-2",
          heading: "For Ben, updated",
        }),
      }

      const result = await runAuthenticatedQuery(updateMutation, context)

      expect(
        context.updatePartnerListPublicationByIDLoader
      ).toHaveBeenCalledWith(
        { partnerListID: "list-abc", publicationID: "pub-2" },
        { heading: "For Ben, updated" }
      )
      expect(context.publishPartnerListPublicationLoader).not.toHaveBeenCalled()
      expect(
        result.publishPartnerListPublication.partnerListPublicationOrError
          .partnerListPublication
      ).toEqual({ internalID: "pub-2", heading: "For Ben, updated" })
    })
  })
})
