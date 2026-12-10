/**
 * Sample content for “Your 2026, Framed”: the same “Maya” sample Force’s
 * review app shows (Force: src/Apps/Framed/fixtures/framed2026.sample.csv).
 *
 * It mirrors one row of the year-in-review export (the Braze columns), so
 * swapping it for per-user data later only changes where the row comes from.
 * Artists and artworks are Gravity IDs or slugs, resolved live.
 */
export interface FramedContent {
  year: number
  firstName: string
  stats: {
    /** A number, or the export’s bucket text (“Under 10”) */
    artworksViewed: string
    /** A number, or the export’s bucket text (“Under 10”) */
    artistsViewed: string
    /** A number, or the export’s bucket text (“Less than 30”) */
    daysActive: string
    /** Month name, e.g. “October” */
    busiestMonth: string | null
  }
  topArtistId: string
  /** Two or three; never repeats the top artist */
  newArtistIds: string[]
  /** A blank slot is skipped; the same work may fill more than one slot */
  wall: {
    centerpieceId: string | null
    commonThreadId: string | null
    firstDiscoveryId: string | null
    newestAdditionId: string | null
  }
  /** Already cleaned up for display; Gravity’s “Other” is “uncategorizable” */
  topMedium: string
  /**
   * “We Think You’ll Love” works for the “On to 2027” rail. Not in the
   * export; the sample’s three stand in until the rail is wired to live
   * recommendations.
   */
  recommendationIds: string[]
}

export const FRAMED_SAMPLE_CONTENT: FramedContent = {
  year: 2026,
  firstName: "Maya",
  stats: {
    artworksViewed: "1284",
    artistsViewed: "163",
    daysActive: "94",
    busiestMonth: "October",
  },
  topArtistId: "diambe",
  newArtistIds: ["wifredo-lam", "kriss-munsya", "tracey-emin"],
  wall: {
    centerpieceId: "diambe-quando-eu-chegar-em-casa-ix",
    commonThreadId: "kriss-munsya-dreams-tonite-1",
    firstDiscoveryId: "wifredo-lam-animaux-fantastiques",
    newestAdditionId: "tracey-emin-just-waiting-2022",
  },
  topMedium: "photography",
  recommendationIds: [
    "leonor-fini-eurydice",
    "betye-saar-betye-saar-hand-signed-and-inscribed-photograph",
    "sammi-lynch-embers-2",
  ],
}
