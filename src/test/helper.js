require("jest-extended")

import fs from "fs"
import dotenv from "dotenv"

if (fs.existsSync(".env.test")) {
  dotenv.config({ path: ".env.test" })
}

// Set up our globals
import sinon from "sinon"
global.sinon = sinon

// prettier-ignore

/**
 * Ensuring that promises fail is actually a little bit tricky,
 * see https://github.com/facebook/jest/issues/2129
 *
 * So until this is built into Jest, then this will do for now
 */

const expectPromiseRejectionToMatch = (promise, failureMessage) => {
  return new Promise((resolve, reject) => {
    promise
      .then(() => {
        const object = {
          message: "Expected this promise to fail",
        }
        return reject(object)
      })
      .catch(e => {
        expect(e.message).toMatch(failureMessage)
        return resolve({})
      })
  })
}

global.expectPromiseRejectionToMatch = expectPromiseRejectionToMatch

/**
 * We want to silence the console output from node-uuid, so we use a mocked module
 *  at __mocks__/node-uuid.js which has it's console muted
 * */
jest.mock("node-uuid")

/**
 * Files that can share the per-worker schema (see sharedSchemaEnvironment.js)
 * get it, and the modules its `instanceof` checks depend on, from the shared copy.
 */
jest.mock("schema/v2", () =>
  global.__SHARED_SCHEMA__
    ? global.__SHARED_SCHEMA__.schema
    : jest.requireActual("schema/v2")
)
jest.mock("graphql", () =>
  global.__SHARED_SCHEMA__
    ? global.__SHARED_SCHEMA__.graphql
    : jest.requireActual("graphql")
)
jest.mock("lib/HTTPError", () =>
  global.__SHARED_SCHEMA__
    ? global.__SHARED_SCHEMA__.HTTPError
    : jest.requireActual("lib/HTTPError")
)

/**
 * Silence all logging, regardless of what levels the dev may have configured in
 * their env file.
 */
jest.mock("debug", () => require("./globalStubs").globalStubs(jest.fn).debug)

/**
 * Mock out feature flag checks.
 */
jest.mock(
  "lib/featureFlags",
  () => require("./globalStubs").globalStubs(jest.fn).featureFlags
)
