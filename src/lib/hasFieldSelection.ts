/* eslint-disable require-yield */

import {
  FieldNode,
  visit,
  FragmentDefinitionNode,
  BREAK,
  GraphQLResolveInfo,
} from "graphql"

const SELECTION_DEPTH_THRESHOLD = 3

export const hasFieldSelection = (
  resolveInfo: GraphQLResolveInfo,
  match: (fieldName: string) => boolean
): boolean => {
  if (!resolveInfo.fieldNodes) return true

  return resolveInfo.fieldNodes.some((rootNode) => {
    let matched = false

    const visitor = (
      fieldNode: FieldNode | FragmentDefinitionNode,
      fragments?: { [key: string]: FragmentDefinitionNode }
    ): void => {
      visit(fieldNode, {
        Field(node, _key, _parent, path, _ancestors) {
          // Stop recursion for nodes deeper than our threshold
          if (path.length > SELECTION_DEPTH_THRESHOLD) {
            return false
          }
          // `__typename` is a meta-field resolved by GraphQL itself and never
          // requires a data loader. The executor may synthesize it into shared
          // FragmentDefinition AST when resolving abstract types, so exclude it
          // here for consistency between inline and spread fragments.
          if (node.name.value === "__typename") {
            return
          }
          if (
            path.length === SELECTION_DEPTH_THRESHOLD &&
            match(node.name.value)
          ) {
            matched = true
            return BREAK
          }
        },
        FragmentSpread(node) {
          const fragmentDef = resolveInfo.fragments[node.name.value]
          visitor(fragmentDef, fragments)
        },
      })
    }
    visitor(rootNode)

    return matched
  })
}

export const hasIntersectionWithSelectionSet = (
  resolveInfo: GraphQLResolveInfo,
  fieldNames: string[]
): boolean => {
  return hasFieldSelection(resolveInfo, (nodeName) =>
    fieldNames.includes(nodeName)
  )
}

export const includesFieldsOtherThanSelectionSet = (
  resolveInfo: GraphQLResolveInfo,
  fieldNames: string[]
): boolean => {
  return hasFieldSelection(
    resolveInfo,
    (nodeName) => !fieldNames.includes(nodeName)
  )
}

export const isSkipped = ({ directives, info }) => {
  if (!directives || !directives.length) return false

  let skipped = false
  directives.forEach((directive) => {
    if (directive.name.value === "skip") {
      directive.arguments &&
        directive.arguments.forEach((arg) => {
          if (arg.name.value === "if") {
            if (arg.value.kind === "Variable") {
              const variableName = arg.value.name.value
              skipped = info.variableValues[variableName]
            } else if (arg.value.kind === "BooleanValue") {
              skipped = arg.value.value
            }
            return
          }
        })
    }
  })
  return skipped
}
