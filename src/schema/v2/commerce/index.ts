/**
 * Native `Commerce*` types, replacing the ones Metaphysics builds today by
 * stitching Exchange's GraphQL schema (`lib/stitching/exchange`). They keep
 * the stitched names and shapes so clients don't change, and resolve the
 * plain objects `restOrderMapping.ts` builds from Exchange REST.
 *
 * Not mounted yet: a type can't share its name with the stitched one, so the
 * swap lands with the stitching removal.
 */
import { GraphQLNamedType, isNamedType } from "graphql"
import * as enums from "./enums"
import * as lineItem from "./lineItem"
import * as mutations from "./mutations"
import * as offer from "./offer"
import * as order from "./order"

export const commerceTypes: GraphQLNamedType[] = [
  enums,
  lineItem,
  mutations,
  offer,
  order,
].flatMap((module) => Object.values(module).filter(isNamedType))
