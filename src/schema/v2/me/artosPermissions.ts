import {
  GraphQLEnumType,
  GraphQLFieldConfig,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLString,
} from "graphql"
import { warn } from "lib/loggers"
import { chunk, keyBy } from "lodash"
import { StringList } from "schema/v2/fields/stringList"
import { PartnerType } from "schema/v2/partner/partner"
import { ResolverContext } from "types/graphql"

const GRAVITY_MAX_PAGE_SIZE = 100

const ArtOSPermissionSourceEnum = new GraphQLEnumType({
  name: "ArtOSPermissionSource",
  values: {
    GRANT: { value: "grant" },
    ROLE: { value: "role" },
  },
})

const ArtOSPermissionsType = new GraphQLObjectType<any, ResolverContext>({
  name: "ArtOSPermissions",
  fields: () => ({
    permissions: {
      type: StringList,
      resolve: ({ permissions }) => permissions ?? [],
    },
    source: {
      type: ArtOSPermissionSourceEnum,
      description:
        "Where the access comes from: a grant, or the artos_support role. Null when there is none.",
      resolve: ({ source }) =>
        ArtOSPermissionSourceEnum.getValues().some(
          ({ value }) => value === source
        )
          ? source
          : null,
    },
  }),
})

export const ArtOSPermissionsField: GraphQLFieldConfig<
  void,
  ResolverContext,
  { partnerID: string }
> = {
  description: "What the current user can do in ArtOS for a partner.",
  type: ArtOSPermissionsType,
  args: { partnerID: { type: new GraphQLNonNull(GraphQLString) } },
  resolve: (_root, { partnerID }, { mePartnerPermissionsLoader }) => {
    if (!mePartnerPermissionsLoader) return null
    return mePartnerPermissionsLoader({ partner_id: partnerID })
  },
}

export const ArtOSPartnersField: GraphQLFieldConfig<void, ResolverContext> = {
  description:
    "Partners the current user holds an ArtOS grant for, for choosing a partner without CMS access. Null when Gravity can’t be reached.",
  type: new GraphQLList(new GraphQLNonNull(PartnerType)),
  resolve: async (
    _root,
    _args,
    { mePartnerPermissionGrantsLoader, partnersLoader }
  ) => {
    if (!mePartnerPermissionGrantsLoader || !partnersLoader) return []
    const grants = await mePartnerPermissionGrantsLoader()
    if (grants.length === 0) return []

    const ids = grants.map(({ partner_id }) => partner_id)
    const pages = await Promise.all(
      chunk(ids, GRAVITY_MAX_PAGE_SIZE).map((page) =>
        partnersLoader({ id: page, size: page.length })
      )
    )
    const partners = keyBy(
      pages.flatMap(({ body }) => body),
      "_id"
    )
    const missing = ids.filter((id) => !partners[id])
    if (missing.length > 0) {
      warn(`Me.artosPartners: no partner for grants ${missing.join(", ")}`)
    }
    return ids.map((id) => partners[id]).filter(Boolean)
  },
}
