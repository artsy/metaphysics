const mockSpan = { addTags: jest.fn(), finish: jest.fn(), setTag: jest.fn() }
jest.mock("dd-trace", () => ({
  __esModule: true,
  default: {
    scope: () => ({ active: () => null }),
    startSpan: () => mockSpan,
  },
}))

import { createCacheTracer } from "../tracer"

describe("createCacheTracer", () => {
  beforeEach(() => jest.clearAllMocks())

  it("finishes the span on a hit", async () => {
    await expect(
      createCacheTracer().get(Promise.resolve("data"))
    ).resolves.toBe("data")

    expect(mockSpan.finish).toHaveBeenCalledTimes(1)
  })

  it("finishes the span on a miss, without marking it as an error", async () => {
    // `cache.get` rejects with no reason on a miss.
    await expect(createCacheTracer().get(Promise.reject())).rejects.toBe(
      undefined
    )

    expect(mockSpan.setTag).toHaveBeenCalledWith("cache.hit", "false")
    expect(mockSpan.addTags).not.toHaveBeenCalled()
    expect(mockSpan.finish).toHaveBeenCalledTimes(1)
  })

  it("tags the span and finishes it on an error", async () => {
    const error = new Error("[Cache#get] Timeout")

    await expect(createCacheTracer().get(Promise.reject(error))).rejects.toBe(
      error
    )

    expect(mockSpan.addTags).toHaveBeenCalledWith({
      "error.type": "Error",
      "error.msg": "[Cache#get] Timeout",
      "error.stack": error.stack,
    })
    expect(mockSpan.finish).toHaveBeenCalledTimes(1)
  })
})
