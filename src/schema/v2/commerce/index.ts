/**
 * The `Commerce*` types. They keep the names and shapes Metaphysics used to
 * stitch in from Exchange's GraphQL schema, so clients don't change, and
 * resolve the plain objects `restOrderMapping.ts` builds from Exchange REST.
 * Root fields are in `rootFields.ts`.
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
