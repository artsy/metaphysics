import { loaderInterface } from "../loader_interface"

const keyFor = (pathGenerator, ...args) => {
  const load = jest.fn(() => Promise.resolve({}))
  loaderInterface({ load } as any, pathGenerator, {})(...args)
  return (load.mock.calls[0] as any)[0].key
}

describe("loaderInterface", () => {
  it("leaves plain ids unchanged", () => {
    expect(keyFor((id) => `artist/${id}/artworks`, "banksy", { page: 2 })).toBe(
      "artist/banksy/artworks?page=2"
    )
  })

  it("encodes ids so they cannot change the path or query", () => {
    expect(keyFor((id) => `artist/${id}`, "banksy?published=false&x=y")).toBe(
      "artist/banksy%3Fpublished%3Dfalse%26x%3Dy?"
    )
    expect(
      keyFor((id) => `artist/${id}/artworks`, "../user/1#", { page: 2 })
    ).toBe("artist/..%2Fuser%2F1%23/artworks?page=2")
  })

  it("encodes each string value of an object id", () => {
    expect(
      keyFor(({ partnerId, showId }) => `partner/${partnerId}/show/${showId}`, {
        partnerId: "p1",
        showId: "s1?featured=true",
      })
    ).toBe("partner/p1/show/s1%3Ffeatured%3Dtrue?")
  })
})
