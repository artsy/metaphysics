import { camelCase } from "lodash"
import {
  GraphQLBoolean,
  GraphQLInputObjectType,
  GraphQLInt,
  GraphQLString,
} from "graphql"
import {
  ARTWORK_FIELD_VISIBILITY_KEYS,
  ViewingRoomArtworkLayoutEnum,
  ViewingRoomElementAlignmentEnum,
  ViewingRoomHeroStyleEnum,
  VIEWING_ROOM_ALIGNED_ELEMENTS,
  ViewingRoomTextAlignmentEnum,
} from "schema/v2/partnerListPublication"

// Generated from ARTWORK_FIELD_VISIBILITY_KEYS (schema/v2/partnerListPublication.ts) —
// the write-side counterpart of ArtworkFieldVisibilityType there. Both are
// built from the same list so a key can't drift between read and write.
const ArtworkFieldVisibilityInputType = new GraphQLInputObjectType({
  name: "ArtworkFieldVisibilityInput",
  fields: Object.fromEntries(
    ARTWORK_FIELD_VISIBILITY_KEYS.map((key) => [
      camelCase(key),
      { type: GraphQLBoolean },
    ])
  ),
})

const ElementAlignmentsInputType = new GraphQLInputObjectType({
  name: "ViewingRoomElementAlignmentsInput",
  description: "Where each element of the room is aligned.",
  fields: Object.fromEntries(
    VIEWING_ROOM_ALIGNED_ELEMENTS.map((element) => [
      camelCase(element),
      { type: ViewingRoomElementAlignmentEnum },
    ])
  ),
})

export interface PartnerListPublicationInputProps {
  passcode?: string
  description?: string
  heading?: string
  subtitle?: string
  name?: string
  curatorialText?: string
  applyBrand?: boolean
  showGalleryName?: boolean
  showLogo?: boolean
  artworkFieldVisibility?: Record<string, boolean>
  heroStyle?: string
  textAlignment?: string
  elementAlignments?: Record<string, string>
  artworkLayout?: string
  artworkColumns?: number
}

// The input fields every mutation that saves a room shares, so create, publish
// and update can't drift apart.
export const partnerListPublicationInputFields = {
  passcode: {
    type: GraphQLString,
    description:
      "Passcode to gate the room. Pass an empty string to clear a previously set passcode.",
  },
  description: {
    type: GraphQLString,
    description: "Plain-text description shown on the published room.",
  },
  heading: {
    type: GraphQLString,
    description: "Optional heading shown on the published room.",
  },
  subtitle: {
    type: GraphQLString,
    description:
      "Optional subtitle under the heading (viewing rooms rebuild). Blank hides it.",
  },
  name: {
    type: GraphQLString,
    description:
      "The gallery's own label for the room (up to 100 characters). Internal, never shown to visitors. Blank clears it.",
  },
  curatorialText: {
    type: GraphQLString,
    description:
      "Long plain-text curatorial text (viewing rooms rebuild). Blank hides it.",
  },
  applyBrand: {
    type: GraphQLBoolean,
    description: "Whether to apply the gallery's brand kit to the room.",
  },
  showGalleryName: {
    type: GraphQLBoolean,
    description: "Whether to show the gallery name on the public page.",
  },
  showLogo: {
    type: GraphQLBoolean,
    description:
      "Whether to show the gallery's brand kit logo on the public page, apart from the gallery name.",
  },
  artworkFieldVisibility: {
    type: ArtworkFieldVisibilityInputType,
    description: "Per-field visibility toggles for artworks in the room.",
  },
  heroStyle: {
    type: ViewingRoomHeroStyleEnum,
    description: "Hero banner style (viewing rooms rebuild).",
  },
  textAlignment: {
    type: ViewingRoomTextAlignmentEnum,
    description: "Alignment of the heading and text (viewing rooms rebuild).",
  },
  elementAlignments: {
    type: ElementAlignmentsInputType,
    description:
      "Where each element of the room is aligned, one by one (viewing rooms rebuild).",
  },
  artworkLayout: {
    type: ViewingRoomArtworkLayoutEnum,
    description: "Artworks as a grid or masonry (viewing rooms rebuild).",
  },
  artworkColumns: {
    type: GraphQLInt,
    description:
      "Number of artwork columns, 2 to 4 (viewing rooms rebuild). Gravity rejects other values.",
  },
}

// Maps the GraphQL input to the params Gravity's publication endpoints take.
// Only keys the client sent are included, so an update leaves the rest alone.
export const buildPartnerListPublicationGravityArgs = ({
  passcode,
  description,
  heading,
  subtitle,
  name,
  curatorialText,
  applyBrand,
  showGalleryName,
  showLogo,
  artworkFieldVisibility,
  heroStyle,
  textAlignment,
  elementAlignments,
  artworkLayout,
  artworkColumns,
}: PartnerListPublicationInputProps): Record<string, unknown> => {
  const gravityArgs: Record<string, unknown> = {}

  // passcode: "" is intentional here, not a bug — it's how a client clears
  // a previously-set passcode. The loader layer's query-string round trip
  // (lib/apis/fetch.ts `constructUrlAndParams`) rewrites an empty string to
  // `null` before it reaches Gravity, and Gravity's own `passcode=` setter
  // treats `nil` (via `new_passcode.presence`) as "clear it" — so an empty
  // string here and an explicit `null` arrive at the same place.
  if (passcode !== undefined) gravityArgs.passcode = passcode
  if (description !== undefined) gravityArgs.description = description
  if (heading !== undefined) gravityArgs.heading = heading
  if (subtitle !== undefined) gravityArgs.subtitle = subtitle
  if (name !== undefined) gravityArgs.name = name
  if (curatorialText !== undefined) gravityArgs.curatorial_text = curatorialText
  if (applyBrand !== undefined) gravityArgs.apply_brand = applyBrand
  if (showGalleryName !== undefined)
    gravityArgs.show_gallery_name = showGalleryName
  if (showLogo !== undefined) gravityArgs.show_logo = showLogo
  if (heroStyle !== undefined) gravityArgs.hero_style = heroStyle
  if (textAlignment !== undefined) gravityArgs.text_alignment = textAlignment
  // An explicit null is treated like an omitted field (left unchanged), not
  // as a request to clear: indexing into it would throw.
  if (elementAlignments != null) {
    // Keyed camelCase on the way in, like artworkFieldVisibility below.
    const alignments: Record<string, string> = {}
    VIEWING_ROOM_ALIGNED_ELEMENTS.forEach((element) => {
      const value = elementAlignments[camelCase(element)]
      if (value !== undefined && value !== null) alignments[element] = value
    })
    gravityArgs.element_alignments = alignments
  }
  if (artworkLayout !== undefined) gravityArgs.artwork_layout = artworkLayout
  if (artworkColumns !== undefined) gravityArgs.artwork_columns = artworkColumns
  if (artworkFieldVisibility != null) {
    const visibility: Record<string, boolean> = {}

    // artworkFieldVisibility is keyed camelCase (it came through
    // ArtworkFieldVisibilityInputType, whose fields are generated the same
    // way), so camelCase(key) is how we read back each snake_case Gravity
    // key from it.
    ARTWORK_FIELD_VISIBILITY_KEYS.forEach((key) => {
      const value = artworkFieldVisibility[camelCase(key)]
      if (value !== undefined) visibility[key] = value
    })

    gravityArgs.artwork_field_visibility = visibility
  }

  return gravityArgs
}
