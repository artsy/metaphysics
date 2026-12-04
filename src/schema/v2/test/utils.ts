// Please do not add schema imports here while stitching is an ENV flag
//
import { graphql, GraphQLError, GraphQLArgs } from "graphql"
import { ResolverContext } from "types/graphql"
import { createLoadersWithAuthentication } from "lib/loaders/loaders_with_authentication"

export const runQueryOrThrow = (
  args: GraphQLArgs,
  execute: typeof graphql = graphql
): Promise<any> => {
  return execute(args).then((result) => {
    if (result.errors) {
      const errors = result.errors.reduce((acc, gqlError) => {
        const error = unpackGraphQLError(gqlError) as Error | CombinedError
        return isCombinedError(error)
          ? [...acc, ...error.errors.map(unpackGraphQLError)]
          : [...acc, error]
      }, [] as Error[])
      if (errors.length === 1) {
        throw toLocalError(errors[0])
      } else {
        const combinedError = new Error("Multiple errors occurred.")
        combinedError.stack = errors
          .map((e) => `${e.message}:\n${e.stack}`)
          .join("\n")
        throw combinedError
      }
    } else {
      return result.data!
    }
  })
}

// Errors from the per-worker shared schema come from another realm, where
// `instanceof Error` fails and Jest's `toThrow` no longer sees them as errors.
const toLocalError = (error: any) =>
  error instanceof Error
    ? error
    : Object.assign(new Error(error.message), error, {
        name: error.name,
        stack: error.stack,
      })

type Omit<T, K> = Pick<T, Exclude<keyof T, K>>

/**
 * Performs a GraphQL query against our schema.
 *
 * On success, the promise resolves with the `data` part of the response.
 *
 * On error, the promise will reject with the original error that was thrown.
 *
 * @param query   The GraphQL query to run.
 * @param context The request specific data, such as `userID` and data-loaders.
 *
 * @todo This assumes there will always be just 1 error, not sure how to handle this differently.
 */
export const runQuery = (
  query,
  context: Partial<
    Omit<ResolverContext, "authenticatedLoaders" | "unauthenticatedLoaders"> & {
      authenticatedLoaders: Partial<ResolverContext["authenticatedLoaders"]>
      unauthenticatedLoaders: Partial<ResolverContext["unauthenticatedLoaders"]>
    }
  > = {
    accessToken: undefined,
    userID: undefined,
  },
  variableValues: { [variableName: string]: any } = {}
) => {
  const shared = (global as any).__SHARED_SCHEMA__
  const { schema } = shared ?? require("schema/v2")
  return runQueryOrThrow(
    {
      schema,
      source: query,
      contextValue: {
        requestIDs: {
          requestID: "123456789",
          xForwardedFor: "123.456.789",
          ...context.requestIDs,
        },
        ...context,
      },
      variableValues,
    },
    shared?.graphql
  )
}

// This is an error class defined in https://github.com/apollographql/graphql-tools/blob/3f87d907af2ac97a32b5ab375bb97198ebfe9e2c/src/stitching/errors.ts#L87-L93
declare class CombinedError extends Error {
  public errors: ReadonlyArray<GraphQLError>
}

const isCombinedError = (
  error: Error | CombinedError
): error is CombinedError =>
  Object.prototype.hasOwnProperty.call(error, "errors")

const unpackGraphQLError = (error: GraphQLError) => error.originalError || error

/**
 * Same as `runQuery` except it simulates an authenticated request.
 *
 * It provides mocks for all authenticated loaders so that tests don’t need to
 * provide those for resolvers that test for the existence of some authenticated
 * loaders not under test.
 *
 * @param query   The GraphQL query to run.
 * @param context The request specific data, such as `userID` and data-loaders.
 * @see runQuery
 */
export const runAuthenticatedQuery = (
  query,
  context: Partial<
    Omit<ResolverContext, "authenticatedLoaders" | "unauthenticatedLoaders"> & {
      authenticatedLoaders: Partial<ResolverContext["authenticatedLoaders"]>
      unauthenticatedLoaders: Partial<ResolverContext["unauthenticatedLoaders"]>
    }
  >
) => {
  const accessToken = "secret"
  const userID = "user-42"
  const loaders = createLoadersWithAuthentication(accessToken, userID, {})
  Object.keys(loaders).forEach((key) => (loaders[key] = jest.fn()))
  return runQuery(query, {
    accessToken,
    userID,
    ...loaders,
    ...context,
  })
}
