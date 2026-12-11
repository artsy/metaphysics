import {
  DEFAULT_ENTITIES,
  SUGGEST_ENTITIES,
} from "schema/v2/search/SearchEntity"

const modeMap = {
  AUTOSUGGEST: {
    fallbackEntities: SUGGEST_ENTITIES,
    pathname: "/match/suggest",
  },
  INTERNAL_AUTOSUGGEST: {
    fallbackEntities: SUGGEST_ENTITIES,
    pathname: "/match/suggest/internal",
  },
  DEFAULT: { fallbackEntities: DEFAULT_ENTITIES, pathname: "/match" },
}

// The search term goes in as a query param, not into the path, so it is
// encoded exactly once.
// Typed `any`, like the gravityLoader it used to return.
export const searchLoader = (gravityLoader): any => {
  const loaders = Object.fromEntries(
    Object.entries(modeMap).map(([mode, { pathname }]) => [
      mode,
      gravityLoader(pathname, {}, { headers: true }),
    ])
  )

  return ({ query, term = query, entities, mode, ...rest }) => {
    const key = Object.prototype.hasOwnProperty.call(modeMap, mode)
      ? mode
      : "DEFAULT"
    const indexes =
      entities || modeMap[key].fallbackEntities.map((index) => index.value)

    return loaders[key]({ term, indexes, ...rest })
  }
}
