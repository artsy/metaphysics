import { ContextModule, OwnerType } from "@artsy/cohesion"
import { HomeViewSection } from "."
import { HomeViewSectionTypeNames } from "../sectionTypes/names"
import type { NavigationPill } from "../sectionTypes/NavigationPills"
import { ResolverContext } from "types/graphql"
import { isFeatureFlagEnabled } from "lib/featureFlags"
import { loadVortexForUser } from "lib/loadVortexForUser"
import moment from "moment"
import { getEigenVersionNumber, isAtLeastVersion } from "lib/semanticVersioning"
import { priceBucketBasedOnPricePreference } from "../helpers/priceBucketBasedOnPricePreference"
import { resolveFeaturedCityGuidePill } from "../helpers/resolveFeaturedCityGuidePill"

export const QuickLinks: HomeViewSection = {
  id: "home-view-section-quick-links",
  contextModule: ContextModule.quickLinks,
  ownerType: OwnerType.quickLinks,
  type: HomeViewSectionTypeNames.HomeViewSectionNavigationPills,
  requiresAuthentication: true,
  resolver: async (_parent, _args, context, _info) => {
    let links = getDisplayableQuickLinks(context)
    links = filterOutArtAssistantPillWhenDisabled(links, context)
    links = await maybeInsertArtworksWithinPriceBudgetLink(links, context)
    links = await maybeInsertYourBidsLink(links, context)

    if (
      isEigenVersionSatisfied(CITY_GUIDE_PILL_MINIMUM_EIGEN_VERSION, context)
    ) {
      const cityGuidePill = resolveFeaturedCityGuidePill()
      if (cityGuidePill.isFeatured) {
        links.unshift(cityGuidePill)
      } else {
        links.push(cityGuidePill)
      }
    }

    links = await maybeInsertFramedLink(links, context)

    return links
  },
}

const FRAMED_YEAR = 2026

/**
 * Tags the pill’s link so visits from the app can be told apart from the
 * year-in-review email’s, which share the same campaign
 */
const FRAMED_PILL_UTM = new URLSearchParams({
  utm_source: "artsy-app",
  utm_medium: "home-view-quick-link",
  utm_campaign: `artsy-framed-${FRAMED_YEAR}`,
}).toString()

/**
 * When the Framed pill shows: ISO 8601, UTC. It starts at 10:00 London time
 * (GMT in December, so 10:00Z), when the team is around to watch the launch.
 * The end is exclusive, so 2027-01-08 midnight keeps all of 7 January.
 * Force's homepage banner uses the same window (`isFramedPromoShowing`).
 */
const FRAMED_PILL_DISPLAY_START_AT = "2026-12-17T10:00:00Z"
const FRAMED_PILL_DISPLAY_END_AT = "2027-01-08T00:00:00Z"

const isFramedPillWindowOpen = (): boolean => {
  const now = moment.utc()

  return (
    now.isSameOrAfter(moment.utc(FRAMED_PILL_DISPLAY_START_AT)) &&
    now.isBefore(moment.utc(FRAMED_PILL_DISPLAY_END_AT))
  )
}

/**
 * Inside the campaign window, users in the “Your 2026, Framed” audience (they
 * have a row in Vortex's framed_years) get a featured pill to their year in
 * review, ahead of every other link. Anyone else, any other time, or any Vortex
 * failure leaves the links as they are.
 */
async function maybeInsertFramedLink(
  links: NavigationPill[],
  context: ResolverContext
): Promise<NavigationPill[]> {
  if (!isFramedPillWindowOpen()) return links

  try {
    const [row] = await loadVortexForUser(context, "vortexFramedYearsLoader", {
      user_id: context.userID,
      year: FRAMED_YEAR,
    })
    if (!row) return links

    const framedPill: NavigationPill = {
      title: `Your ${FRAMED_YEAR}, Framed`,
      href: `/framed/${FRAMED_YEAR}?${FRAMED_PILL_UTM}`,
      // Cohesion has no Framed owner type yet
      ownerType: OwnerType.quickLinks,
      icon: undefined,
      // The app draws its glow around featured pills
      isFeatured: true,
    }

    return [framedPill, ...links]
  } catch {
    return links
  }
}

const ART_ASSISTANT_PILL_HREF = "/art-assistant"

/**
 * The Art Assistant backend (AIAgentTurn) is gated on `onyx_ai_agent-turn`, so
 * hide the pill from users outside that rollout — otherwise it opens a feature
 * they can't use.
 */
function filterOutArtAssistantPillWhenDisabled(
  links: NavigationPill[],
  context: ResolverContext
) {
  if (isFeatureFlagEnabled("onyx_ai_agent-turn", { userId: context.userID })) {
    return links
  }

  return links.filter((link) => link.href !== ART_ASSISTANT_PILL_HREF)
}

const CITY_GUIDE_PILL_MINIMUM_EIGEN_VERSION = { major: 9, minor: 19, patch: 0 }

function isEigenVersionSatisfied(
  minimumEigenVersion: NavigationPill["minimumEigenVersion"],
  context: ResolverContext
) {
  const actualEigenVersion = getEigenVersionNumber(context.userAgent as string)

  if (!actualEigenVersion || !minimumEigenVersion) return true

  return isAtLeastVersion(actualEigenVersion, minimumEigenVersion)
}

function getDisplayableQuickLinks(context: ResolverContext) {
  const quickLinks = QUICK_LINKS

  return quickLinks.filter((quickLink) =>
    isEigenVersionSatisfied(quickLink.minimumEigenVersion, context)
  )
}

export const QUICK_LINKS: Array<NavigationPill> = [
  {
    title: "Art Assistant",
    href: "/art-assistant",
    ownerType: OwnerType.artAssistant,
    icon: "SparklesMessageIcon",
    minimumEigenVersion: { major: 9, minor: 18, patch: 0 }, // Art Assistant shipped in 9.18.0; older icon-less builds degrade to text
  },
  {
    title: "Discover Daily",
    href: "/infinite-discovery",
    ownerType: OwnerType.infiniteDiscovery,
    icon: "ImageSetIcon",
    minimumEigenVersion: { major: 8, minor: 67, patch: 0 }, // same constraint as InfiniteDiscovery section
  },
  {
    title: "Auctions",
    href: "/auctions",
    ownerType: OwnerType.auctions,
    icon: "GavelIcon",
  },
  /*
   * see below for optional Your Bids link inserted here
   */
  {
    title: "New This Week",
    href: "/collection/new-this-week",
    ownerType: OwnerType.collection,
    icon: undefined,
  },
  {
    title: "Articles",
    href: "/articles",
    ownerType: OwnerType.articles,
    icon: "PublicationIcon",
  },
  {
    title: "Statement Pieces",
    href: "/collection/statement-pieces",
    ownerType: OwnerType.collection,
    icon: undefined,
  },
  {
    title: "Paintings",
    href: "/gene/painting",
    ownerType: OwnerType.gene,
    icon: "ArtworkIcon",
  },
  {
    title: "Galleries for You",
    href: "galleries-for-you",
    ownerType: OwnerType.galleriesForYou,
    icon: "InstitutionIcon",
  },
  {
    title: "Shows for You",
    href: "/shows-for-you",
    ownerType: OwnerType.shows,
    icon: undefined,
  },
  {
    title: "Featured Fairs",
    href: "/featured-fairs",
    ownerType: OwnerType.featuredFairs,
    icon: "FairIcon",
  },
]

/**
 * If the user has currently active bids then we insert
 * the **Your Bids** link immediately after the **Auctions** link.
 * We return the (maybe) updated full list of quick links.
 */
async function maybeInsertYourBidsLink(
  links: NavigationPill[],
  context: ResolverContext
): Promise<NavigationPill[]> {
  const { MyBids } = require("schema/v2/me/myBids")
  const bids = await MyBids.resolve?.({}, {}, context, {} as any)
  const hasBids = bids?.active?.length > 0
  const auctionsIndex = links.findIndex((link) => link.href === "/auctions")

  if (hasBids && auctionsIndex >= 0) {
    const yourBids: NavigationPill = {
      title: "Your Bids",
      href: "/inbox",
      ownerType: OwnerType.inbox,
      icon: undefined,
    }
    links.splice(auctionsIndex + 1, 0, yourBids)
  }

  return links
}

/**
 * If the use has a price preference set in Vortex, we insert
 * the **Art Under $X** link immediately after the **Auctions** link.
 * We return the (maybe) updated full list of quick links.
 */
async function maybeInsertArtworksWithinPriceBudgetLink(
  links: NavigationPill[],
  context: ResolverContext
): Promise<NavigationPill[]> {
  const { UserPricePreference } = require("schema/v2/me/userPricePreference")

  const pricePreference = await UserPricePreference.resolve?.(
    {},
    {},
    context,
    {} as any
  )

  if (pricePreference) {
    const priceBucket = priceBucketBasedOnPricePreference(pricePreference)

    if (!priceBucket) {
      return links
    }

    const auctionsIndex = links.findIndex((link) => link.href === "/auctions")

    const priceBudgetPill: NavigationPill = {
      title: priceBucket.text,
      href: `/collect?price_range=${priceBucket.priceRange}`,
      ownerType: OwnerType.collect,
      icon: undefined,
      minimumEigenVersion: { major: 8, minor: 75, patch: 0 }, // when /collect screen was added to the app
    }

    links.splice(auctionsIndex + 1, 0, priceBudgetPill)
  }

  return links
}
