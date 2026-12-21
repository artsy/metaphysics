import { ResolverContext } from "types/graphql"
import artnetDataManagers from "lib/apis/artnetDataManagers"

// See resolver-specs/artnet/ArtListingFilters_Input.md
// `EntityFilter_Input` and `CreatorFilter_Input` use `ids` in GraphQL, but the
// REST API calls the same field `keys`. Other filter shapes (eg,
// `EnumFilter_Input`) already match the REST API.
const mapFilters = (filters?: Record<string, any> | null) => {
  if (!filters) return filters
  const mapped: Record<string, any> = {}
  for (const [name, filter] of Object.entries(filters)) {
    if (filter && typeof filter === "object" && "ids" in filter) {
      const { ids, ...rest } = filter
      mapped[name] = { ...rest, keys: ids }
    } else {
      mapped[name] = filter
    }
  }
  return mapped
}

const searchListings = async (
  { artnetEnv, artnetUserHeaders }: ResolverContext,
  body: Record<string, any>
) => {
  const { body: results } = await artnetDataManagers(
    artnetEnv(),
    "coredata/v2/artwork-listings/search",
    {
      method: "POST",
      userHeaders: artnetUserHeaders(),
      body: { ...body, filters: mapFilters(body.filters) },
    }
  )
  return results
}

// See resolver-specs/artnet/_Query.md
export default {
  Query: {
    publicArtworkListings: (
      _root: unknown,
      { freeformTextQuery, filters, page, pageSize }: Record<string, any>,
      context: ResolverContext
    ) =>
      searchListings(context, { freeformTextQuery, filters, page, pageSize }),

    artworkListings: (
      _root: unknown,
      args: Record<string, any>,
      context: ResolverContext
    ) => {
      const {
        freeformTextQuery,
        filters,
        page,
        pageSize,
        subscriptionId,
        subscriptionScope,
      } = args
      return searchListings(context, {
        freeformTextQuery,
        filters,
        page,
        pageSize,
        subscriptionId,
        subscriptionScope,
      })
    },
  },
}
