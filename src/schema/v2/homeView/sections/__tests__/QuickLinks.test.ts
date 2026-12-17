import gql from "lib/gql"
import { runAuthenticatedQuery } from "schema/v2/test/utils"
import { isFeatureFlagEnabled } from "lib/featureFlags"

jest.mock("lib/featureFlags", () => ({
  isFeatureFlagEnabled: jest.fn(() => false),
}))

const mockIsFeatureFlagEnabled = isFeatureFlagEnabled as jest.Mock

// The real featured city guide is only promoted inside a date window, so the
// real clock would change what these tests see. Pin it to a window in the past
// (not featured) by default; individual tests can move it.
const NOT_FEATURED_WINDOW = {
  displayStartAt: "2000-01-01T00:00:00Z",
  displayEndAt: "2000-01-02T00:00:00Z",
}

const mockFeaturedCityGuide = {
  citySlug: "london-united-kingdom",
  title: "London City Guide",
  ...NOT_FEATURED_WINDOW,
}

jest.mock("schema/v2/homeView/sections/featuredCityGuides", () => ({
  // A getter, so the (hoisted) mock reads the variable at call time.
  get FEATURED_CITY_GUIDE() {
    return mockFeaturedCityGuide
  },
}))

// Mock the resolver functions - these will be accessed via require() inside QuickLinks resolver
const mockMyBidsResolve = jest.fn()
const mockUserPricePreferenceResolve = jest.fn()

/**
 * Intercept dynamic require() calls in the QuickLinks resolver.
 *
 * This is necessary because the QuickLinks resolver uses dynamic require() calls
 * inside async functions to load dependencies. Jest's standard module mocking
 * doesn't work in this case because:
 * 1. The require() calls happen at runtime inside the resolver
 * 2. Mocking the entire modules breaks GraphQL schema validation
 *
 * This approach allows us to provide mock implementations for just the resolver
 * functions while keeping the GraphQL types intact.
 */
const originalRequire = global.require
const mockedRequire = jest.fn((moduleName: string) => {
  if (moduleName === "schema/v2/me/myBids") {
    return {
      MyBids: {
        resolve: mockMyBidsResolve,
      },
    }
  }
  if (moduleName === "schema/v2/me/userPricePreference") {
    return {
      UserPricePreference: {
        resolve: mockUserPricePreferenceResolve,
      },
    }
  }
  // Fall back to the original require for all other modules
  return originalRequire(moduleName)
})

beforeAll(() => {
  global.require = mockedRequire as any
})

afterAll(() => {
  global.require = originalRequire
})

describe("QuickLinks", () => {
  const query = gql`
    {
      homeView {
        section(id: "home-view-section-quick-links") {
          __typename
          internalID
          contextModule
          ownerType
          ... on HomeViewSectionNavigationPills {
            navigationPills {
              title
              icon
              href
              ownerType
            }
          }
        }
      }
    }
  `

  beforeEach(() => {
    Object.assign(mockFeaturedCityGuide, NOT_FEATURED_WINDOW)
    mockIsFeatureFlagEnabled.mockImplementation(
      (flag) => flag === "onyx_ai_agent-turn"
    )
    // Setup the mock resolver responses
    mockMyBidsResolve.mockResolvedValue({ active: [] })
    mockUserPricePreferenceResolve.mockResolvedValue(null)
  })

  it("returns the section's data", async () => {
    const { homeView } = await runAuthenticatedQuery(query, {})

    expect(homeView.section).toMatchInlineSnapshot(`
      {
        "__typename": "HomeViewSectionNavigationPills",
        "contextModule": "quickLinks",
        "internalID": "home-view-section-quick-links",
        "navigationPills": [
          {
            "href": "/art-assistant",
            "icon": "SparklesMessageIcon",
            "ownerType": "artAssistant",
            "title": "Art Assistant",
          },
          {
            "href": "/infinite-discovery",
            "icon": "ImageSetIcon",
            "ownerType": "infiniteDiscovery",
            "title": "Discover Daily",
          },
          {
            "href": "/auctions",
            "icon": "GavelIcon",
            "ownerType": "auctions",
            "title": "Auctions",
          },
          {
            "href": "/collection/new-this-week",
            "icon": null,
            "ownerType": "collection",
            "title": "New This Week",
          },
          {
            "href": "/articles",
            "icon": "PublicationIcon",
            "ownerType": "articles",
            "title": "Articles",
          },
          {
            "href": "/collection/statement-pieces",
            "icon": null,
            "ownerType": "collection",
            "title": "Statement Pieces",
          },
          {
            "href": "/gene/painting",
            "icon": "ArtworkIcon",
            "ownerType": "gene",
            "title": "Paintings",
          },
          {
            "href": "galleries-for-you",
            "icon": "InstitutionIcon",
            "ownerType": "galleriesForYou",
            "title": "Galleries for You",
          },
          {
            "href": "/shows-for-you",
            "icon": null,
            "ownerType": "shows",
            "title": "Shows for You",
          },
          {
            "href": "/featured-fairs",
            "icon": "FairIcon",
            "ownerType": "featuredFairs",
            "title": "Featured Fairs",
          },
          {
            "href": "/city-guide",
            "icon": "MapPinIcon",
            "ownerType": "cityGuideGuide",
            "title": "City Guide",
          },
        ],
        "ownerType": "quickLinks",
      }
    `)
  })

  describe("When a quick link specifies a minimum Eigen version", () => {
    describe("When Eigen < minimum version", () => {
      it("does not return the quick link", async () => {
        const contextWithOldEigen = {
          userAgent: "Artsy-Mobile/8.66.0 Eigen/8.66.0",
        }

        const { homeView } = await runAuthenticatedQuery(
          query,
          contextWithOldEigen
        )

        const discoverDailyLink = homeView.section.navigationPills.find(
          (pill) => pill.title === "Discover Daily"
        )

        expect(discoverDailyLink).toBeUndefined()
      })
    })

    describe("When Eigen >= minimum version", () => {
      it("does return the quick link", async () => {
        const contextWithNewEigen = {
          userAgent: "Artsy-Mobile/8.67.0 Eigen/8.67.0",
        }

        const { homeView } = await runAuthenticatedQuery(
          query,
          contextWithNewEigen
        )

        const discoverDailyLink = homeView.section.navigationPills.find(
          (pill) => pill.title === "Discover Daily"
        )

        expect(discoverDailyLink).toBeDefined()
      })
    })

    describe("When the request is not from Eigen", () => {
      it("does return the quick link", async () => {
        const contextFromWeb = {
          userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ...",
        }

        const { homeView } = await runAuthenticatedQuery(query, contextFromWeb)

        const discoverDailyLink = homeView.section.navigationPills.find(
          (pill) => pill.title === "Discover Daily"
        )

        expect(discoverDailyLink).toBeDefined()
      })
    })
  })

  describe("The art assistant pill", () => {
    it("appears before Discover Daily", async () => {
      const { homeView } = await runAuthenticatedQuery(query, {})

      const titles = homeView.section.navigationPills.map((pill) => pill.title)
      const artAssistantIndex = titles.indexOf("Art Assistant")
      const discoverDailyIndex = titles.indexOf("Discover Daily")

      expect(artAssistantIndex).toBeGreaterThanOrEqual(0)
      expect(artAssistantIndex).toBeLessThan(discoverDailyIndex)
    })

    it("links to the art assistant with the artAssistant owner type", async () => {
      const { homeView } = await runAuthenticatedQuery(query, {})

      const artAssistantLink = homeView.section.navigationPills.find(
        (pill) => pill.title === "Art Assistant"
      )

      expect(artAssistantLink).toMatchObject({
        href: "/art-assistant",
        icon: "SparklesMessageIcon",
        ownerType: "artAssistant",
      })
    })

    describe("When the onyx_ai_agent-turn flag is off for the user", () => {
      it("is not returned", async () => {
        mockIsFeatureFlagEnabled.mockImplementation(() => false)

        const { homeView } = await runAuthenticatedQuery(query, {})

        const artAssistantLink = homeView.section.navigationPills.find(
          (pill) => pill.title === "Art Assistant"
        )

        expect(artAssistantLink).toBeUndefined()
      })
    })

    describe("When Eigen is below the minimum version", () => {
      it("is not returned", async () => {
        const { homeView } = await runAuthenticatedQuery(query, {
          userAgent: "Artsy-Mobile/9.17.0 Eigen/9.17.0",
        })

        const artAssistantLink = homeView.section.navigationPills.find(
          (pill) => pill.title === "Art Assistant"
        )

        expect(artAssistantLink).toBeUndefined()
      })
    })

    describe("When Eigen is at or above the minimum version", () => {
      it("is returned", async () => {
        const { homeView } = await runAuthenticatedQuery(query, {
          userAgent: "Artsy-Mobile/9.18.0 Eigen/9.18.0",
        })

        const artAssistantLink = homeView.section.navigationPills.find(
          (pill) => pill.title === "Art Assistant"
        )

        expect(artAssistantLink).toBeDefined()
      })
    })

    describe("When the request is not from Eigen", () => {
      it("is returned", async () => {
        const { homeView } = await runAuthenticatedQuery(query, {
          userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ...",
        })

        const artAssistantLink = homeView.section.navigationPills.find(
          (pill) => pill.title === "Art Assistant"
        )

        expect(artAssistantLink).toBeDefined()
      })
    })
  })

  describe("The city guide pill", () => {
    describe("When Eigen is below the minimum version", () => {
      it("is not returned", async () => {
        const contextWithOldEigen = {
          userAgent: "Artsy-Mobile/9.18.0 Eigen/9.18.0",
        }

        const { homeView } = await runAuthenticatedQuery(
          query,
          contextWithOldEigen
        )

        const cityGuideLink = homeView.section.navigationPills.find(
          (pill) => pill.title === "City Guide"
        )

        expect(cityGuideLink).toBeUndefined()
      })
    })

    describe("When Eigen is at or above the minimum version", () => {
      it("is returned", async () => {
        const contextWithNewEigen = {
          userAgent: "Artsy-Mobile/9.19.0 Eigen/9.19.0",
        }

        const { homeView } = await runAuthenticatedQuery(
          query,
          contextWithNewEigen
        )

        const cityGuideLink = homeView.section.navigationPills.find(
          (pill) => pill.title === "City Guide"
        )

        expect(cityGuideLink).toBeDefined()
      })
    })

    describe("When the request is not from Eigen", () => {
      it("is returned", async () => {
        const contextFromWeb = {
          userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ...",
        }

        const { homeView } = await runAuthenticatedQuery(query, contextFromWeb)

        const cityGuideLink = homeView.section.navigationPills.find(
          (pill) => pill.title === "City Guide"
        )

        expect(cityGuideLink).toBeDefined()
      })
    })

    describe("When a featured city guide is active", () => {
      it("is promoted to the front with the featured title", async () => {
        const dayMs = 24 * 60 * 60 * 1000
        Object.assign(mockFeaturedCityGuide, {
          displayStartAt: new Date(Date.now() - dayMs).toISOString(),
          displayEndAt: new Date(Date.now() + dayMs).toISOString(),
        })

        const { homeView } = await runAuthenticatedQuery(query, {
          userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ...",
        })

        const [firstPill] = homeView.section.navigationPills

        expect(firstPill).toEqual({
          href: "/city-guide?citySlug=london-united-kingdom",
          icon: "MapPinIcon",
          ownerType: "cityGuideGuide",
          title: "London City Guide",
        })
        expect(
          homeView.section.navigationPills.filter(
            (pill) => pill.ownerType === "cityGuideGuide"
          )
        ).toHaveLength(1)
      })
    })
  })

  describe("The Framed pill", () => {
    const setNow = (iso: string) => {
      jest.spyOn(Date, "now").mockReturnValue(new Date(iso).getTime())
    }

    beforeEach(() => {
      setNow("2026-12-20T12:00:00Z")
    })

    afterEach(() => {
      jest.restoreAllMocks()
    })

    const FRAMED_PILL = {
      // Tagged so visits from the app can be told apart from the email’s
      href:
        "/framed/2026?utm_source=artsy-app&utm_medium=home-view-quick-link&utm_campaign=artsy-framed-2026",
      icon: null,
      ownerType: "quickLinks",
      title: "Your 2026, Framed",
    }

    const contextWithFramedRows = (rows: unknown[]) => {
      const vortexFramedYearsLoader = jest.fn(async () => ({ data: rows }))
      return {
        context: { authenticatedLoaders: { vortexFramedYearsLoader } },
        vortexFramedYearsLoader,
      }
    }

    it("comes first for a user with a 2026 Framed", async () => {
      const { context, vortexFramedYearsLoader } = contextWithFramedRows([
        { user_id: "user-42", year: 2026 },
      ])

      const { homeView } = await runAuthenticatedQuery(query, context)

      expect(homeView.section.navigationPills[0]).toEqual(FRAMED_PILL)
      expect(vortexFramedYearsLoader).toHaveBeenCalledWith(
        expect.objectContaining({ year: 2026 })
      )
    })

    it("is featured, so the app highlights it", async () => {
      const featuredQuery = gql`
        {
          homeView {
            section(id: "home-view-section-quick-links") {
              ... on HomeViewSectionNavigationPills {
                navigationPills {
                  title
                  isFeatured
                }
              }
            }
          }
        }
      `
      const { context } = contextWithFramedRows([
        { user_id: "user-42", year: 2026 },
      ])

      const { homeView } = await runAuthenticatedQuery(featuredQuery, context)

      expect(homeView.section.navigationPills[0]).toEqual({
        title: "Your 2026, Framed",
        isFeatured: true,
      })
    })

    it("stays first while a featured city guide is active", async () => {
      const dayMs = 24 * 60 * 60 * 1000
      Object.assign(mockFeaturedCityGuide, {
        displayStartAt: new Date(Date.now() - dayMs).toISOString(),
        displayEndAt: new Date(Date.now() + dayMs).toISOString(),
      })
      const { context } = contextWithFramedRows([
        { user_id: "user-42", year: 2026 },
      ])

      const { homeView } = await runAuthenticatedQuery(query, context)
      const [first, second] = homeView.section.navigationPills

      expect(first).toEqual(FRAMED_PILL)
      expect(second.title).toEqual("London City Guide")
    })

    it("is not returned for a user without a 2026 Framed", async () => {
      const { context } = contextWithFramedRows([])

      const { homeView } = await runAuthenticatedQuery(query, context)

      expect(
        homeView.section.navigationPills.some((pill) =>
          pill.href.startsWith("/framed/2026")
        )
      ).toBe(false)
    })

    describe("only from 10:00 London time on 17 December 2026 through 7 January 2027", () => {
      const rows = [{ user_id: "user-42", year: 2026 }]

      it.each([
        [
          "a second before 10:00 London time on 17 December",
          "2026-12-17T09:59:59Z",
        ],
        ["the day after", "2027-01-08T00:00:00Z"],
      ])("is not returned %s, and Vortex isn't asked", async (_, now) => {
        setNow(now)
        const { context, vortexFramedYearsLoader } = contextWithFramedRows(rows)

        const { homeView } = await runAuthenticatedQuery(query, context)

        expect(
          homeView.section.navigationPills.some((pill) =>
            pill.href.startsWith("/framed/2026")
          )
        ).toBe(false)
        expect(vortexFramedYearsLoader).not.toHaveBeenCalled()
      })

      it.each([
        ["from 10:00 London time on 17 December", "2026-12-17T10:00:00Z"],
        ["through the last day", "2027-01-07T23:59:59Z"],
      ])("is first %s", async (_, now) => {
        setNow(now)
        const { context } = contextWithFramedRows(rows)

        const { homeView } = await runAuthenticatedQuery(query, context)

        expect(homeView.section.navigationPills[0]).toEqual(FRAMED_PILL)
      })
    })

    it("leaves the other links in place when Vortex fails", async () => {
      const vortexFramedYearsLoader = jest.fn(async () => {
        throw new Error("Vortex is down")
      })

      const { homeView } = await runAuthenticatedQuery(query, {
        authenticatedLoaders: { vortexFramedYearsLoader },
      })

      expect(homeView.section.navigationPills[0].title).toEqual("Art Assistant")
      expect(
        homeView.section.navigationPills.some((pill) =>
          pill.href.startsWith("/framed/2026")
        )
      ).toBe(false)
    })
  })
})
