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
    const url = gravityURLFor({ query: "a&b=c?#", entities: ["ARTIST"] })
    expect(url).toBe("/match?term=a%26b%3Dc%3F%23&indexes%5B%5D=ARTIST")
  })

  it("uses the mode's path and fallback indexes", () => {
    const url = gravityURLFor({ query: "andy", mode: "AUTOSUGGEST" })
    expect(url).toMatch(/^\/match\/suggest\?term=andy&indexes%5B%5D=/)
  })
})
