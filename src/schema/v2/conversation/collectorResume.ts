import {
  GraphQLObjectType,
  GraphQLString,
  GraphQLNonNull,
  GraphQLBoolean,
  GraphQLInt,
} from "graphql"
import { CollectorProfileType } from "schema/v2/CollectorProfile/collectorProfile"
import { CollectorResumeNotesConnection } from "schema/v2/partner/PartnerUserNote/PartnerUserNoteType"
import { ResolverContext } from "types/graphql"

export const CollectorResume = new GraphQLObjectType<any, ResolverContext>({
  name: "CollectorResume",
  fields: () => ({
    // Required here to avoid a circular import
    buyerActivity: require("../commerce/rootFields")
      .CollectorResumeBuyerActivity,
    collectorProfile: {
      type: new GraphQLNonNull(CollectorProfileType),
      resolve: ({ collectorProfile }) => collectorProfile,
    },
    isCollectorFollowingPartner: {
      type: new GraphQLNonNull(GraphQLBoolean),
      description: "The Collector follows the Gallery profile",
      resolve: ({ isCollectorFollowingPartner }) => isCollectorFollowingPartner,
    },
    userId: {
      type: new GraphQLNonNull(GraphQLString),
      description:
        "Collector's ID used to stitch buyerActivity with the Exchange schema",
      resolve: ({ userId }) => userId,
    },
    partnerId: {
      type: new GraphQLNonNull(GraphQLString),
      description: "ID of the partner responding to the conversation",
      resolve: ({ partnerId }) => partnerId,
    },
    notesConnection: CollectorResumeNotesConnection,
    purchases: {
      type: CollectorPurchasesType,
      description: "non-bnmo Collector's purchase history",
      resolve: ({ purchases }) => purchases,
    },
  }),
})

const CollectorPurchasesType = new GraphQLObjectType<any, ResolverContext>({
  name: "purchases",
  fields: {
    totalAuctionCount: {
      type: new GraphQLNonNull(GraphQLInt),
      description: "Total number of auction winning bids",
      resolve: ({ auction }) => auction || 0,
    },
    totalPrivateSaleCount: {
      type: new GraphQLNonNull(GraphQLInt),
      description: "Total number of private sales",
      resolve: (data) => data["private sale"] || 0,
    },
  },
})
