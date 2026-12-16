import localSchema from "./schema"
import { lexicographicSortSchema } from "graphql"

export const schema = lexicographicSortSchema(localSchema)
