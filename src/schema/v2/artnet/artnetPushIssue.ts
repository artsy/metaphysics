import {
  GraphQLBoolean,
  GraphQLEnumType,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql"
import GraphQLJSON from "graphql-type-json"
import { ResolverContext } from "types/graphql"
import { InternalIDFields } from "../object_identification"
import { date } from "../fields/date"
import {
  ArtnetCreatorCandidateGravityResponse,
  ArtnetCreatorCandidateType,
} from "./artnetCreatorCandidate"

export interface ArtnetPushIssueGravityResponse {
  id: string
  artnet_artwork_id: string
  artnet_push_task_id: string | null
  artnet_artwork_image_id: string | null
  artwork_id: string | null
  action_type: string
  field: string | null
  code: string
  severity: "error" | "warning" | "unknown"
  message: string
  attempted_value: Record<string, unknown> | null
  candidates?: ArtnetCreatorCandidateGravityResponse[] | null
  retryable?: boolean
  occurred_at: string
}

// Mirrors ArtnetPushIssue::SEVERITIES in Gravity. A value added there has to be added here.
export const ArtnetPushIssueSeverityType = new GraphQLEnumType({
  name: "ArtnetPushIssueSeverity",
  values: {
    ERROR: {
      value: "error",
      description: "Artnet did not apply what was pushed.",
    },
    UNKNOWN: {
      value: "unknown",
      description:
        "Gravity stopped asking how the push turned out, so whether Artnet applied it is not known.",
    },
    WARNING: {
      value: "warning",
      description:
        "Artnet applied the push but left something out, such as an image it could not download or a medium it does not know.",
    },
  },
})

// Mirrors ArtnetPushIssue::FIELDS in Gravity. A value added there has to be added here.
export const ArtnetPushIssueFieldType = new GraphQLEnumType({
  name: "ArtnetPushIssueField",
  values: {
    ARTIST: { value: "artist" },
    AVAILABILITY: { value: "availability" },
    DESCRIPTION: { value: "description" },
    DIMENSIONS: { value: "dimensions" },
    EDITION_LABEL: { value: "edition_label" },
    EDITIONS: { value: "editions" },
    EXCLUDE_FROM_ALL_ARTWORKS: { value: "exclude_from_all_artworks" },
    IMAGES: { value: "images" },
    MATERIALS: { value: "materials" },
    MEDIUMS: { value: "mediums" },
    PRICE: { value: "price" },
    PUBLISHED: { value: "published" },
    TITLE: { value: "title" },
    YEAR: { value: "year" },
  },
})

export const ArtnetPushIssueType = new GraphQLObjectType<
  ArtnetPushIssueGravityResponse,
  ResolverContext
>({
  name: "ArtnetPushIssue",
  description:
    "Something that went wrong, or may have, when a change was pushed to Artnet. An issue stays open until a later push of the same field lands, it is retried, or it is dismissed.",
  fields: {
    ...InternalIDFields,
    actionType: {
      type: new GraphQLNonNull(GraphQLString),
      description:
        "The operation that raised the issue: Create, Edit, Delete, Publish or Unpublish.",
      resolve: ({ action_type }) => action_type,
    },
    artnetArtworkImageID: {
      type: GraphQLString,
      description:
        "The ArtnetArtworkImage the issue is about, when Artnet's message named one.",
      resolve: ({ artnet_artwork_image_id }) => artnet_artwork_image_id,
    },
    attemptedValue: {
      type: GraphQLJSON,
      description:
        "What the push sent to Artnet for this field, in Artnet's own shape. Null for an issue about images or the whole record.",
      resolve: ({ attempted_value }) => attempted_value ?? null,
    },
    candidates: {
      type: new GraphQLList(new GraphQLNonNull(ArtnetCreatorCandidateType)),
      description:
        "The creators a user can choose from, best first, as Artnet ranked them when the issue was raised. Set on a `creator_unconfirmed` issue; null otherwise.",
      resolve: ({ candidates }) => candidates ?? null,
    },
    code: {
      type: new GraphQLNonNull(GraphQLString),
      description:
        "Gravity's classification of what Artnet said, such as `image_too_small`, `invalid_year`, `publish_requires_image`, `create_failed` or `outcome_unknown`. `unrecognized` when Artnet said something Gravity has no classification for. An artist Gravity could not send is `creator_unconfirmed` (choose from `candidates`), `creator_not_found` or `creator_lookup_failed`.",
    },
    field: {
      type: ArtnetPushIssueFieldType,
      description:
        "What the issue is about. Null when it is about the whole record, such as a Create or a Delete that did not go through.",
    },
    isRetryable: {
      type: new GraphQLNonNull(GraphQLBoolean),
      description:
        "Whether `retryArtnetPushIssue` can push what this issue is about again.",
      resolve: ({ retryable }) => retryable ?? false,
    },
    message: {
      type: new GraphQLNonNull(GraphQLString),
      description:
        "Artnet's own message with any image URL removed, or Gravity's reason for giving up.",
    },
    occurredAt: date(({ occurred_at }) => occurred_at),
    severity: {
      type: new GraphQLNonNull(ArtnetPushIssueSeverityType),
    },
  },
})
