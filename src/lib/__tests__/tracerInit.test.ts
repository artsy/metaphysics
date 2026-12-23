jest.mock("dd-trace", () => ({
  __esModule: true,
  default: { init: jest.fn(), use: jest.fn() },
}))

import tracer from "dd-trace"
import { init } from "../tracer"

describe("init", () => {
  it("does not create a span for every resolved GraphQL field", () => {
    init()

    expect(tracer.use).toHaveBeenCalledWith(
      "graphql",
      expect.objectContaining({ depth: 0 })
    )
  })
})
