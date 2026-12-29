import { readFileSync } from "fs"
import { join } from "path"
import { makeExecutableSchema, mergeSchemas } from "@graphql-tools/schema"
import { MapperKind, mapSchema, getRootTypeMap } from "@graphql-tools/utils"
import {
  GraphQLInterfaceType,
  GraphQLObjectType,
  GraphQLSchema,
  GraphQLUnionType,
  isSpecifiedScalarType,
} from "graphql"
import { GraphQLDateTime } from "graphql-scalars"
import { buildHTTPExecutor } from "@graphql-tools/executor-http"
import { wrapSchema } from "@graphql-tools/wrap"
import type { AsyncExecutor } from "@graphql-tools/utils"
import { buildSchema } from "graphql"
import { ARTNET_USERS_GRAPHQL_URLS } from "./lib/artnetEnv"
import { loggedFetch } from "./lib/loggedFetch"
import { ResolverContext } from "./types/graphql"
import { artnetResolvers, resolvers } from "./resolvers"

const readSDL = (file: string) => readFileSync(join(__dirname, file), "utf8")

/**
 * Prefixes every type (except the root types) and every root field of a schema,
 * so it can be merged into another schema without name collisions.
 */
function prefixSchema(schema: GraphQLSchema, prefix: string): GraphQLSchema {
  const rootTypeNames = new Set(
    [...getRootTypeMap(schema).values()].map((type) => type.name)
  )
  const prefixed = (name: string) => `${prefix}${name}`

  // `resolveType` functions return type names, which are about to change.
  const withPrefixedResolveType = (
    type: GraphQLInterfaceType | GraphQLUnionType
  ) => {
    const { resolveType } = type.toConfig()
    if (!resolveType) return type
    const config = type.toConfig()
    config.resolveType = async (...args: any[]) => {
      const result = await (resolveType as any)(...args)
      return typeof result === "string" ? prefixed(result) : result
    }
    return type instanceof GraphQLInterfaceType
      ? new GraphQLInterfaceType(config as any)
      : new GraphQLUnionType(config as any)
  }

  return mapSchema(schema, {
    [MapperKind.TYPE]: (type) => {
      if (
        rootTypeNames.has(type.name) ||
        isSpecifiedScalarType(type) ||
        type.name.startsWith("__")
      ) {
        return undefined
      }
      if (
        type instanceof GraphQLInterfaceType ||
        type instanceof GraphQLUnionType
      ) {
        type = withPrefixedResolveType(type)
      }
      const config = (type as GraphQLObjectType).toConfig()
      const Ctor = type.constructor as new (config: any) => typeof type
      return new Ctor({ ...config, name: prefixed(type.name) })
    },
    [MapperKind.ROOT_FIELD]: (_fieldConfig, fieldName) => [
      prefixed(fieldName),
      _fieldConfig,
    ],
  })
}

const artsySchema = prefixSchema(
  makeExecutableSchema({
    typeDefs: readSDL("schema/artsy.graphql"),
    resolvers,
  }),
  "artsy_"
)

const artnetSchema = makeExecutableSchema({
  typeDefs: readSDL("schema/artnet-coredata.graphql"),
  resolvers: { ...artnetResolvers, DateTime: GraphQLDateTime },
})

// The users schema is resolved by a remote GraphQL server, whose URL depends on
// the request's Artnet environment. Operations are forwarded as-is (arguments,
// selections, variables).
const httpExecutors = new Map<string, ReturnType<typeof buildHTTPExecutor>>()

const usersExecutor: AsyncExecutor = async (request) => {
  const context = (request.context as unknown) as ResolverContext
  const env = context.artnetEnv()
  const endpoint = ARTNET_USERS_GRAPHQL_URLS[env]
  if (!endpoint) {
    throw new Error(`The Artnet users service isn't configured for "${env}"`)
  }

  let executor = httpExecutors.get(endpoint)
  if (!executor) {
    executor = buildHTTPExecutor({
      endpoint,
      fetch: loggedFetch,
      headers: (executionRequest) => {
        const context = (executionRequest?.context as unknown) as ResolverContext
        const { xArtnetToken, xArtnetUserID } = context ?? {}
        return {
          ...context?.artnetUserHeaders?.(),
          ...(xArtnetToken && { "x-artnet-token": xArtnetToken }),
          ...(xArtnetUserID && { "x-artnet-user-id": xArtnetUserID }),
        }
      },
    })
    httpExecutors.set(endpoint, executor)
  }
  return executor(request) as any
}

const artnetUsersSchema = wrapSchema({
  schema: buildSchema(readSDL("schema/artnet-users.graphql")),
  executor: usersExecutor,
})

// Root fields from all schemas (`Query`) are merged.
export const schema = mergeSchemas({
  schemas: [artsySchema, artnetSchema, artnetUsersSchema],
})
