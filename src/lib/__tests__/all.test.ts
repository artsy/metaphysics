/* eslint-disable promise/always-return */
import { allViaLoader } from "lib/all"

describe("all", () => {
  it("fans out all the requests", () => {
    const loader = jest
      .fn()
      .mockReturnValueOnce(
        Promise.resolve({
          headers: { "x-total-count": 22 },
        })
      )
      .mockReturnValue(Promise.resolve({}))

    return allViaLoader(loader, { params: { size: 10 } }).then((artworks) => {
      expect(artworks.length).toBe(3) // 3 pages of 10 each to get 22 works

      // FIXME: The /shows endpoint does not return a count with size=0
      // expect(loader.mock.calls[0][0].size).toBe(0)
      expect(loader.mock.calls[0][0].page).toBe(1)
      expect(loader.mock.calls[0][0].total_count).toBe(true)
      expect(loader.mock.calls[1][0].page).toBe(1)
      expect(loader.mock.calls[2][0].page).toBe(2)
      expect(loader.mock.calls[3][0].page).toBe(3)
    })
  })

  describe("maxItems", () => {
    const buildLoader = () => {
      return jest.fn((params) => {
        return Promise.resolve({
          body: Array.from({ length: params.size }, (_, index) => {
            return `${params.page}-${index}`
          }),
          headers: { "x-total-count": 1000 },
        })
      })
    }

    it("only fetches the pages it needs and trims the rest", async () => {
      const loader = buildLoader()

      const items = await allViaLoader(loader, {
        params: { size: 10 },
        maxItems: 25,
      })

      expect(items).toHaveLength(25)
      // 1 count call + 3 pages, not the 100 pages 1000 items would take
      expect(loader).toHaveBeenCalledTimes(4)
    })

    it("fetches everything when it is not set", async () => {
      const loader = buildLoader()

      const items = await allViaLoader(loader, { params: { size: 100 } })

      expect(items).toHaveLength(1000)
    })
  })
})
