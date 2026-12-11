import { loaderInterface } from "lib/loaders/api/loader_interface"
import { constructUrlAndParams } from "lib/apis/fetch"
import { searchLoader } from "../searchLoader"

// The URL fetch would send to Gravity for a search
const gravityURLFor = (args) => {
  const load = jest.fn(() => Promise.resolve({}))
  const gravityLoader = (path, globalParams) =>
    loaderInterface({ load } as any, path, globalParams)
  searchLoader(gravityLoader)(args)
  const key = (load.mock.calls[0] as any)[0].key
  return constructUrlAndParams("GET", key).url
}

describe("searchLoader", () => {
  it("encodes the search term once", () => {
    const url = gravityURLFor({
      query: "paul hutchinson",
      entities: ["ARTIST"],
      page: 1,
    })
    expect(url).toBe(
      "/match?term=paul%20hutchinson&indexes%5B%5D=ARTIST&page=1"
    )
  })

  it("keeps reserved characters inside the term", () => {
    const url = gravityURLFor({
      query: "a&b=c?#100%+1",
      entities: ["ARTIST"],
    })
    expect(url).toBe(
      "/match?term=a%26b%3Dc%3F%23100%25%2B1&indexes%5B%5D=ARTIST"
    )
  })

  it("uses the mode's path and fallback indexes", () => {
    const url = gravityURLFor({ query: "andy", mode: "AUTOSUGGEST" })
    expect(url).toMatch(/^\/match\/suggest\?term=andy&indexes%5B%5D=/)
  })

  it("supports the term parameter and INTERNAL_AUTOSUGGEST mode", () => {
    const url = gravityURLFor({
      term: "paul hutchinson",
      mode: "INTERNAL_AUTOSUGGEST",
      entities: ["ARTIST"],
    })
    expect(url).toBe(
      "/match/suggest/internal?term=paul%20hutchinson&indexes%5B%5D=ARTIST"
    )
  })

  it("falls back to the default mode for unknown or prototype mode keys", () => {
    for (const mode of ["SITE", "BOGUS", "toString"]) {
      const url = gravityURLFor({
        query: "andy",
        mode,
        entities: ["ARTIST"],
      })
      expect(url).toBe("/match?term=andy&indexes%5B%5D=ARTIST")
    }
  })

  it("requests headers for every search mode", () => {
    const gravityLoader = jest.fn(() => jest.fn())
    searchLoader(gravityLoader)

    expect(gravityLoader).toHaveBeenCalledTimes(3)
    expect(gravityLoader).toHaveBeenCalledWith("/match", {}, { headers: true })
    expect(gravityLoader).toHaveBeenCalledWith(
      "/match/suggest",
      {},
      { headers: true }
    )
    expect(gravityLoader).toHaveBeenCalledWith(
      "/match/suggest/internal",
      {},
      { headers: true }
    )
  })
})
