const mockIncrement = jest.fn()

jest.mock("lib/stats", () => ({
  getStatsClient: () => ({ increment: mockIncrement }),
}))

import { recordTurnOutcome, turnOutcome } from "../turnMetrics"

describe("turnOutcome", () => {
  it.each([
    ["aborted", null, "aborted"],
    ["error", "partial", "error"],
    ["max_iterations", null, "max_iterations"],
    ["rate_limited", null, "rate_limited"],
    ["stop", "Here are some works.", "ok"],
    ["stop", null, "no_answer"],
    ["stop", "", "no_answer"],
  ])(
    "maps stopReason %s with message %j to %s",
    (stopReason, message, outcome) => {
      expect(turnOutcome({ stopReason, message })).toEqual(outcome)
    }
  )
})

describe("recordTurnOutcome", () => {
  beforeEach(() => mockIncrement.mockReset())

  it("increments ai_agent.turn tagged with the outcome", () => {
    recordTurnOutcome({ stopReason: "aborted", message: null })

    expect(mockIncrement).toHaveBeenCalledWith("ai_agent.turn", 1, {
      outcome: "aborted",
    })
  })

  it("never throws when the stats client fails", () => {
    mockIncrement.mockImplementation(() => {
      throw new Error("statsd down")
    })

    expect(() =>
      recordTurnOutcome({ stopReason: "stop", message: "Hi" })
    ).not.toThrow()
  })
})
