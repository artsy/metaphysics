import {
  GraphQLNamedType,
  GraphQLSchema,
  lexicographicSortSchema,
  printType,
} from "graphql"
import { schema } from "schema/v2"
import { commerceTypes } from "../index"

const sorted = (types: GraphQLNamedType[]) =>
  lexicographicSortSchema(new GraphQLSchema({ types }))

describe("native Commerce types", () => {
  const native = sorted(commerceTypes)
  const stitched = lexicographicSortSchema(schema)

  it.each(commerceTypes.map(({ name }) => name))(
    "%s matches the stitched type",
    (name) => {
      expect(printType(native.getType(name)!)).toEqual(
        printType(stitched.getType(name)!)
      )
    }
  )
})
