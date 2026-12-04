/**
 * Stubs every test gets, both in Jest's per-file modules (helper.js, with
 * `jest.fn`) and in the shared schema (sharedSchemaEnvironment.js).
 */
const globalStubs = (fn) => ({
  debug: () => fn(),
  featureFlags: {
    isFeatureFlagEnabled: fn(),
    initializeFeatureFlags: fn(),
  },
})

module.exports = { globalStubs }
