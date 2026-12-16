import { getPrincipalFieldDirectivePath } from "directives/principalField/getPrincipalFieldDirectivePath"
import { isEqual } from "lodash"
import { statusCodeForError } from "lib/graphqlErrorHandler"
import { GraphQLDirective, DirectiveLocation } from "graphql"

export const PrincipalFieldDirective = new GraphQLDirective({
  name: "principalField",
  locations: [DirectiveLocation.FIELD],
})

export const principalFieldDirectiveExtension = (documentAST, result) => {
  const path = getPrincipalFieldDirectivePath(documentAST)
  const extensions = {}
  if (path.length && result.errors && result.errors.length) {
    const error = result.errors.find((e) => isEqual(e.path, path))
    if (!error) return extensions

    const httpStatusCode = statusCodeForError(error)
    if (httpStatusCode) {
      extensions["principalField"] = { httpStatusCode }
    }
  }

  return extensions
}
