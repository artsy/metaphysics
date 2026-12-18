import {
  GraphQLBoolean,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql"
import { ResolverContext } from "types/graphql"

// Artnet's own shape, which Gravity passes through verbatim.
export interface ArtnetCreatorCandidateGravityResponse {
  id: string
  name: string
  isCollaboration: boolean
  birthYear?: number | null
  deathYear?: number | null
  nationalities?: string[]
  members?: { id: string; name: string }[]
  isExactMembership?: boolean | null
}

const ArtnetCreatorCandidateMemberType = new GraphQLObjectType<
  { id: string; name: string },
  ResolverContext
>({
  name: "ArtnetCreatorCandidateMember",
  description: "A member of an Artnet collaboration.",
  fields: {
    artnetID: {
      type: new GraphQLNonNull(GraphQLString),
      description: "The member's Artnet artist ID.",
      resolve: ({ id }) => id,
    },
    name: {
      type: new GraphQLNonNull(GraphQLString),
    },
  },
})

export const ArtnetCreatorCandidateType = new GraphQLObjectType<
  ArtnetCreatorCandidateGravityResponse,
  ResolverContext
>({
  name: "ArtnetCreatorCandidate",
  description:
    "An Artnet artist or collaboration a user can choose as an artwork's creator when Artnet isn't confident of one.",
  fields: {
    artnetID: {
      type: new GraphQLNonNull(GraphQLString),
      description:
        "Artnet's ID for the creator: what Gravity pushes as the artwork's artist when a user chooses this candidate.",
      resolve: ({ id }) => id,
    },
    birthYear: {
      type: GraphQLInt,
      resolve: ({ birthYear }) => birthYear ?? null,
    },
    deathYear: {
      type: GraphQLInt,
      resolve: ({ deathYear }) => deathYear ?? null,
    },
    isCollaboration: {
      type: new GraphQLNonNull(GraphQLBoolean),
    },
    isExactMembership: {
      type: GraphQLBoolean,
      description:
        "For a collaboration found through its members: false when it has members beyond the artwork's artists. Null for a candidate found by its own name.",
      resolve: ({ isExactMembership }) => isExactMembership ?? null,
    },
    members: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(ArtnetCreatorCandidateMemberType))
      ),
      description:
        "A collaboration's members, when it was found through them. Otherwise empty.",
      resolve: ({ members }) => members ?? [],
    },
    name: {
      type: new GraphQLNonNull(GraphQLString),
    },
    nationalities: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(GraphQLString))
      ),
      resolve: ({ nationalities }) => nationalities ?? [],
    },
  },
})
