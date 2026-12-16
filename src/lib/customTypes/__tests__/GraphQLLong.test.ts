import {
  graphql,
  GraphQLObjectType,
  GraphQLSchema,
  GraphQLString,
} from "graphql"
import { GraphQLLong } from "../GraphQLLong"

const schema = new GraphQLSchema({
  query: new GraphQLObjectType({
    name: "Query",
    fields: {
      echo: {
        type: GraphQLString,
        args: { value: { type: GraphQLLong } },
        resolve: (_source, { value }) => JSON.stringify(value),
      },
    },
  }),
})

const echo = (value: string) =>
  graphql({ schema, source: `{ echo(value: ${value}) }` })

describe("GraphQLLong", () => {
  it("parses an integer literal", async () => {
    expect(await echo("9007199254740991")).toEqual({
      data: { echo: "9007199254740991" },
    })
  })

  it("passes an explicit null through", async () => {
    expect(await echo("null")).toEqual({ data: { echo: "null" } })
  })

  it.each(['"not a number"', "1.5", "9007199254740992"])(
    "rejects %s instead of reading it as null",
    async (value) => {
      const result = await echo(value)

      expect(result.data).toBeUndefined()
      expect(result.errors?.[0].message).toMatch(
        /Expected value of type "Long"/
      )
    }
  )
})
