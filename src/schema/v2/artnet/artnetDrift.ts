import {
  GraphQLBoolean,
  GraphQLList,
  GraphQLObjectType,
  GraphQLString,
} from "graphql"
import { ResolverContext } from "types/graphql"
import { date } from "../fields/date"

export interface ArtnetDriftIssueGravityResponse {
  fields: string[]
  action_type: string
  push_task_id: string
  messages: string[]
  gave_up: boolean
  unconfirmed: boolean
  occurred_at: string
}

export interface ArtnetDriftGravityResponse {
  issues: ArtnetDriftIssueGravityResponse[]
}

export const ArtnetDriftIssueType = new GraphQLObjectType<
  ArtnetDriftIssueGravityResponse,
  ResolverContext
>({
  name: "ArtnetDriftIssue",
  description:
    "One push to Artnet that is still unaccounted for, and the fields it asserted. Artnet reports no severity and no failure state — work that went wrong comes back complete, carrying messages — so an issue says the push has not been shown to have landed, not that it failed.",
  fields: {
    fields: {
      type: new GraphQLList(GraphQLString),
      description:
        "What this push asserted that Artnet is not known to hold: `title`, `mediums`, `price`, `images`, `published` and so on. A later push carrying the same field is what clears it, so a clean edit of one field never speaks for another.",
      resolve: ({ fields }) => fields ?? [],
    },
    actionType: {
      type: GraphQLString,
      description:
        "The operation sent: Create, Edit, Delete, Publish or Unpublish.",
      resolve: ({ action_type }) => action_type,
    },
    pushTaskID: {
      type: GraphQLString,
      description: "Gravity's ledger row for this push.",
      resolve: ({ push_task_id }) => push_task_id,
    },
    messages: {
      type: new GraphQLList(GraphQLString),
      description:
        "What Artnet said about the push, verbatim, plus Gravity's own reason when it gave up. A message can be a warning about work that still succeeded, such as an image Artnet could not add to an artwork it did create. Empty when Artnet never answered at all.",
      resolve: ({ messages }) => messages ?? [],
    },
    gaveUp: {
      type: GraphQLBoolean,
      description:
        "True when Gravity stopped asking how the push turned out, so the outcome is unknown rather than bad.",
      resolve: ({ gave_up }) => gave_up ?? false,
    },
    unconfirmed: {
      type: GraphQLBoolean,
      description:
        "True when Artnet never reported an outcome and nothing is left to ask it, so what it did with the push is unknown.",
      resolve: ({ unconfirmed }) => unconfirmed ?? false,
    },
    occurredAt: date(({ occurred_at }) => occurred_at),
  },
})

export const ArtnetDriftType = new GraphQLObjectType<
  ArtnetDriftGravityResponse,
  ResolverContext
>({
  name: "ArtnetDrift",
  description:
    "Where Artnet probably does not hold what this record says it does. Gravity records a push the moment Artnet accepts it, before Artnet has done the work, so a push Artnet rejected, never answered for, or that Gravity gave up on leaves the two disagreeing. Null once every field's latest push has come back cleanly; nothing else acknowledges these.",
  fields: {
    issues: {
      type: new GraphQLList(ArtnetDriftIssueType),
      description:
        "One entry per push still unaccounted for, most recent first. Artnet attaches its messages to a push rather than to a field, so every field that push carried is listed together.",
      resolve: ({ issues }) => issues ?? [],
    },
  },
})
