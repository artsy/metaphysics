/**
 * A user’s row from Vortex’s `framed_years`, which mirrors the year-in-review
 * export (the Braze columns). Artists and artworks are Gravity IDs.
 */
export interface FramedYearRow {
  user_id: string
  year: number
  first_name: string | null
  /** A number, or the export’s bucket text (“Under 10”) */
  artworks_viewed: string | null
  /** A number, or the export’s bucket text (“Under 10”) */
  artists_viewed: string | null
  /** A number, or the export’s bucket text (“Less than 30”) */
  days_active: string | null
  /** Month name, e.g. “October” */
  busiest_month: string | null
  top_artist_id: string | null
  /** Two or three */
  new_artist_ids: string[]
  early_artwork_id: string | null
  latest_artwork_id: string | null
  centerpiece_artwork_id: string | null
  /** Already cleaned up for display; Gravity’s “Other” is “uncategorizable” */
  top_medium: string | null
  medium_artwork_id: string | null
}

export interface FramedContent {
  year: number
  firstName: string | null
  stats: {
    artworksViewed: string
    artistsViewed: string
    daysActive: string
    busiestMonth: string | null
  }
  topArtistId: string | null
  newArtistIds: string[]
  /** A blank slot is skipped; the same work may fill more than one slot */
  wall: {
    centerpieceId: string | null
    commonThreadId: string | null
    firstDiscoveryId: string | null
    newestAdditionId: string | null
  }
  topMedium: string | null
}

export const framedContentFromRow = (row: FramedYearRow): FramedContent => ({
  year: row.year,
  firstName: row.first_name,
  stats: {
    artworksViewed: row.artworks_viewed ?? "",
    artistsViewed: row.artists_viewed ?? "",
    daysActive: row.days_active ?? "",
    busiestMonth: row.busiest_month,
  },
  topArtistId: row.top_artist_id,
  newArtistIds: row.new_artist_ids ?? [],
  wall: {
    centerpieceId: row.centerpiece_artwork_id,
    commonThreadId: row.medium_artwork_id,
    firstDiscoveryId: row.early_artwork_id,
    newestAdditionId: row.latest_artwork_id,
  },
  topMedium: row.top_medium,
})
