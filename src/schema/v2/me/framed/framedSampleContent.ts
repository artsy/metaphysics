/**
 * Sample content for “Your 2026, Framed”, the same sample Force’s review app
 * shows (Force: src/Apps/Framed/fixtures/framed2026.sample.csv).
 *
 * Every signed-in user gets this until the per-user data from the warehouse is
 * served by Vortex. Only the shape is final: stats are raw counts, and artists
 * and artworks are Gravity slugs resolved live.
 */
export interface FramedContent {
  year: number
  stats: {
    activeDaysCount: number
    artistsEngagedCount: number
    artworksViewedCount: number
    /** 1–12 */
    busiestMonth: number
  }
  /** Already cleaned up for display; Gravity’s “Other” is “uncategorizable” */
  topMedium: string
  /**
   * Three header works: earliest save, most viewed, most recent save, then top
   * medium. When a user is short on works, slots fall back to the top artist or
   * a new artist, shown with that artist’s image.
   */
  hero: Array<{ artworkSlug: string } | { artistSlug: string }>
  topArtist: { artistSlug: string; featureArtworkSlug: string }
  /** Two or three; never duplicated */
  newArtistSlugs: string[]
  /** The same work may fill more than one slot */
  wall: {
    centerpieceSlug: string
    commonThreadSlug: string
    firstDiscoverySlug: string
    newestAdditionSlug: string
  }
  /** The same three works for everyone until “We think you’ll love” is in */
  recommendationSlugs: string[]
}

export const FRAMED_SAMPLE_CONTENT: FramedContent = {
  year: 2026,
  stats: {
    activeDaysCount: 94,
    artistsEngagedCount: 163,
    artworksViewedCount: 1284,
    busiestMonth: 10,
  },
  topMedium: "photography",
  hero: [
    { artworkSlug: "diambe-quando-eu-chegar-em-casa-ix" },
    { artworkSlug: "paolo-pibi-liminal-1" },
    { artworkSlug: "kriss-munsya-dreams-tonite-1" },
  ],
  topArtist: {
    artistSlug: "diambe",
    featureArtworkSlug: "diambe-honeycomb-ii",
  },
  newArtistSlugs: ["wifredo-lam", "kriss-munsya", "tracey-emin"],
  wall: {
    centerpieceSlug: "diambe-quando-eu-chegar-em-casa-ix",
    commonThreadSlug: "kriss-munsya-dreams-tonite-1",
    firstDiscoverySlug: "wifredo-lam-animaux-fantastiques",
    newestAdditionSlug: "tracey-emin-just-waiting-2022",
  },
  recommendationSlugs: [
    "leonor-fini-eurydice",
    "betye-saar-betye-saar-hand-signed-and-inscribed-photograph",
    "sammi-lynch-embers-2",
  ],
}
