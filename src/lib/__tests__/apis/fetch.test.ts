import http from "http"
import { AddressInfo } from "net"
import { parse } from "qs"
import fetch, { constructUrlAndParams } from "../../apis/fetch"
import { toKey, toQueryString } from "../../helpers"

describe("fetch", () => {
  let server: http.Server
  let base: string
  let received: {
    method?: string
    url?: string
    headers: http.IncomingHttpHeaders
    body: string
  }
  let respond: http.RequestListener

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      const chunks: Buffer[] = []
      req.on("data", (chunk) => chunks.push(chunk))
      req.on("end", () => {
        const { method, url, headers } = req
        received = {
          method,
          url,
          headers,
          body: Buffer.concat(chunks).toString(),
        }
        respond(req, res)
      })
    })
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", () => resolve())
    )
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  })

  afterAll(() => {
    server.closeAllConnections()
    server.close()
  })

  beforeEach(() => {
    respond = (_req, res) => res.end(`{ "foo": "bar" }`)
  })

  it("parses the response and returns its headers", async () => {
    respond = (_req, res) => {
      res.setHeader("X-Total-Count", "42")
      res.end(`{ "foo": "bar" }`)
    }

    const { body, headers } = await fetch(`${base}/foo`)

    expect(body.foo).toBe("bar")
    expect(headers["x-total-count"]).toBe("42")
  })

  it("resolves with an empty body", async () => {
    respond = (_req, res) => res.writeHead(204).end()

    expect((await fetch(`${base}/foo`, { method: "DELETE" })).body).toBe("")
  })

  it("rejects connection errors", async () => {
    await expect(fetch("http://127.0.0.1:1/foo")).rejects.toMatchObject({
      code: "ECONNREFUSED",
    })
  })

  it("rejects when the response is not JSON", async () => {
    respond = (_req, res) => res.end("{ not json }")

    await expect(fetch(`${base}/foo`)).rejects.toThrow(/Expected property/)
  })

  it("rejects when the response takes longer than the timeout", async () => {
    respond = () => undefined

    await expect(fetch(`${base}/foo`, { timeout: 50 })).rejects.toMatchObject({
      code: "UND_ERR_HEADERS_TIMEOUT",
    })
  })

  it("rejects an error status, without leaking the host in the message", async () => {
    const errorBody = `{ "type": "other_error", "message": "undefined method \`[]' for nil:NilClass" }`
    respond = (_req, res) => res.writeHead(400).end(errorBody)

    const error = await fetch(`${base}/api/v1/me`).catch((e) => e)

    expect(error.url).toEqual(`${base}/api/v1/me`)
    expect(error.message).toEqual(`http://upstream/api/v1/me - ${errorBody}`)
    expect(error.statusCode).toEqual(400)
    expect(error.body).toEqual(errorBody)
  })

  it("keeps error messages parseable by Eigen's /http.* (\\{.*)$/", async () => {
    respond = (_req, res) =>
      res.writeHead(400).end(`{"error":"Email is invalid"}`)

    const error = await fetch(`${base}/api/v1/me?email=a@b.c`).catch((e) => e)

    // Copied from eigen src/app/Scenes/MyAccount/updateMyUserProfile.ts
    const jsonString = error.message.match(/http.* (\{.*)$/)?.[1]
    expect(JSON.parse(jsonString).error).toEqual("Email is invalid")
  })

  it("parses the error body of a request that sent JSON", async () => {
    respond = (_req, res) => res.writeHead(400).end(`{"error":"Invalid"}`)

    const error = await fetch(`${base}/me?name=a`, { method: "PUT" }).catch(
      (e) => e
    )

    expect(error.body).toEqual({ error: "Invalid" })
    expect(error.message).toEqual("http://upstream/me - Bad Request")
  })

  it("sends headers, but skips undefined ones", async () => {
    await fetch(`${base}/foo`, {
      headers: { "X-ACCESS-TOKEN": "token", "X-XAPP-TOKEN": undefined },
      userAgent: "Eigen",
    })

    expect(received.headers["user-agent"]).toBe("Eigen; Metaphysics")
    expect(received.headers["x-access-token"]).toBe("token")
    expect(received.headers).not.toHaveProperty("x-xapp-token")
  })

  it("moves query params to a JSON body for a PUT", async () => {
    await fetch(`${base}/me?name=Percy&bio=`, { method: "PUT" })

    expect(received.method).toBe("PUT")
    expect(received.url).toBe("/me")
    expect(received.headers["content-type"]).toBe("application/json")
    expect(JSON.parse(received.body)).toEqual({ name: "Percy", bio: null })
  })

  it("sends a form URL-encoded", async () => {
    await fetch(`${base}/entries.json`, {
      method: "POST",
      form: { entry: { source_key: "a b.jpg", metadata: { id: 1 } } },
    })

    expect(received.headers["content-type"]).toBe(
      "application/x-www-form-urlencoded"
    )
    expect(parse(received.body)).toEqual({
      entry: { source_key: "a b.jpg", metadata: { id: "1" } },
    })
  })

  it("does not resolve `..` segments in the path", async () => {
    await fetch(`${base}/api/v1/partner/../genome`)

    expect(received.url).toBe("/api/v1/partner/../genome")
  })

  it("follows redirects for a GET, but not for a POST", async () => {
    respond = (req, res) =>
      req.url === "/old"
        ? res.writeHead(302, { Location: "/new" }).end()
        : res.end(`{ "foo": "bar" }`)

    expect((await fetch(`${base}/old`)).body.foo).toBe("bar")
    await expect(
      fetch(`${base}/old`, { method: "POST" })
    ).rejects.toMatchObject({ statusCode: 302 })
  })
})

describe("constructUrlAndParams", () => {
  it("passes thru the url for a GET without query params", () => {
    const { url, body, json } = constructUrlAndParams(
      "GET",
      "https://staging.artsy.net/api/v1/artist/andy-warhol"
    )
    expect(url).toEqual("https://staging.artsy.net/api/v1/artist/andy-warhol")
    expect(body).toBeUndefined()
    expect(json).toBeUndefined()
  })

  it("passes thru the url for a GET with simple query params", () => {
    const { url, body, json } = constructUrlAndParams(
      "GET",
      "https://staging.artsy.net/api/v1/filter/artworks?acquireable=true"
    )
    expect(url).toEqual(
      "https://staging.artsy.net/api/v1/filter/artworks?acquireable=true"
    )
    expect(body).toBeUndefined()
    expect(json).toBeUndefined()
  })

  it("converts GET request array params to bracket notation", () => {
    const { url, body, json } = constructUrlAndParams(
      "GET",
      "https://staging.artsy.net/api/v1/filter/artworks?tags[0]=painting&tags[1]=sculpture"
    )
    // URL-encoded brackets: %5B = [ and %5D = ]
    expect(url).toEqual(
      "https://staging.artsy.net/api/v1/filter/artworks?tags%5B%5D=painting&tags%5B%5D=sculpture"
    )
    expect(body).toBeUndefined()
    expect(json).toBeUndefined()
  })

  it("handles GET request with multiple array params using indices", () => {
    const { url, body, json } = constructUrlAndParams(
      "GET",
      "https://staging.artsy.net/api/v1/filter/artworks?artist_ids[0]=id1&artist_ids[1]=id2&gene_ids[0]=gene1"
    )
    // URL-encoded brackets: %5B = [ and %5D = ]
    expect(url).toEqual(
      "https://staging.artsy.net/api/v1/filter/artworks?artist_ids%5B%5D=id1&artist_ids%5B%5D=id2&gene_ids%5B%5D=gene1"
    )
    expect(body).toBeUndefined()
    expect(json).toBeUndefined()
  })

  it("handles GET request with nested arrays", () => {
    const { url, body, json } = constructUrlAndParams(
      "GET",
      "https://staging.artsy.net/api/v1/filter/artworks?filter[0][type]=painting&filter[0][medium]=oil&filter[1][type]=sculpture"
    )
    // Nested arrays get converted to bracket notation with URL encoding
    expect(url).toEqual(
      "https://staging.artsy.net/api/v1/filter/artworks?filter%5B%5D%5Btype%5D=painting&filter%5B%5D%5Bmedium%5D=oil&filter%5B%5D%5Btype%5D=sculpture"
    )
    expect(body).toBeUndefined()
    expect(json).toBeUndefined()
  })

  it("preserves GET request with already bracket notation arrays", () => {
    const { url, body, json } = constructUrlAndParams(
      "GET",
      "https://staging.artsy.net/api/v1/filter/artworks?tags[]=painting&tags[]=sculpture"
    )
    // Even with existing brackets, they get URL-encoded
    expect(url).toEqual(
      "https://staging.artsy.net/api/v1/filter/artworks?tags%5B%5D=painting&tags%5B%5D=sculpture"
    )
    expect(body).toBeUndefined()
    expect(json).toBeUndefined()
  })

  const methods = ["PUT", "POST", "DELETE"]

  methods.forEach((method) => {
    describe(`for a ${method} request`, () => {
      it("removes query params", () => {
        const { url, body, json } = constructUrlAndParams(
          method,
          "https://staging.artsy.net/api/v1/me/token?client_application_id=blah"
        )
        expect(url).toEqual("https://staging.artsy.net/api/v1/me/token")
        expect(body).toEqual({ client_application_id: "blah" })
        expect(json).toBeTruthy()
      })

      it("works for arrays", () => {
        const { url, body, json } = constructUrlAndParams(
          method,
          "https://staging.artsy.net/api/v1/me/token?client_application_id[]=blah&client_application_id[]=cool"
        )
        expect(url).toEqual("https://staging.artsy.net/api/v1/me/token")
        expect(body).toEqual({
          client_application_id: ["blah", "cool"],
        })
        expect(json).toBeTruthy()
      })
    })
  })

  it("correctly stringifies object-formatted array data", () => {
    const { body } = constructUrlAndParams(
      "PUT",
      "https://staging.artsy.net/api/v1/filter/artworks?0=foo&1=bar"
    )

    expect(body).toEqual(["foo", "bar"])
  })

  it("correctly handles simple arrays with bracket notation", () => {
    const { body } = constructUrlAndParams(
      "POST",
      "https://staging.artsy.net/api/v1/artworks/collections/batch?artwork_ids[]=id1&artwork_ids[]=id2&add_to[]=coll1"
    )

    expect(body).toEqual({
      artwork_ids: ["id1", "id2"],
      add_to: ["coll1"],
    })
  })

  it("correctly handles mixed data types", () => {
    const { body } = constructUrlAndParams(
      "PUT",
      "https://staging.artsy.net/api/v1/artist/banksy?name=Banksy&tags[]=street&tags[]=graffiti&public=true"
    )

    expect(body).toEqual({
      name: "Banksy",
      tags: ["street", "graffiti"],
      public: "true",
    })
  })

  it("correctly handles nested arrays with objects using indexed notation", () => {
    const { body } = constructUrlAndParams(
      "PUT",
      "https://staging.artsy.net/api/v1/artwork_import/123/image_matches?images[0][id]=img1&images[0][position]=0&images[1][id]=img2&images[1][position]=1"
    )

    expect(body).toEqual({
      images: [
        { id: "img1", position: "0" },
        { id: "img2", position: "1" },
      ],
    })
  })

  it("handles double bracket notation", () => {
    const { body } = constructUrlAndParams(
      "PUT",
      "artwork_import/123/image_matches?images[][id]=img1&images[][position]=0&images[][id]=img2&images[][position]=1"
    )

    // Current behavior - creates arrays within single object
    expect(body).toEqual({
      images: [
        {
          id: ["img1", "img2"],
          position: ["0", "1"],
        },
      ],
    })
  })

  it("should handle indexed notation correctly", () => {
    const { body } = constructUrlAndParams(
      "PUT",
      "artwork_import/123/image_matches?images[0][id]=img1&images[0][position]=0&images[1][id]=img2&images[1][position]=1"
    )

    expect(body).toEqual({
      images: [
        { id: "img1", position: "0" },
        { id: "img2", position: "1" },
      ],
    })
  })

  it("test backwards compatibility with toQueryString helper", () => {
    // Test simple arrays
    const simpleArray = { tags: ["tag1", "tag2"] }
    const simpleQuery = toQueryString(simpleArray)
    const simpleParsed = parse(simpleQuery, { arrayLimit: 1000 })

    expect(simpleParsed).toEqual({ tags: ["tag1", "tag2"] })

    // Test complex nested objects
    const complexArray = {
      images: [
        { id: "img1", position: 0 },
        { id: "img2", position: 1 },
      ],
    }
    const complexQuery = toQueryString(complexArray)
    const complexParsed = parse(complexQuery, { arrayLimit: 1000 })

    expect(complexParsed).toEqual({
      images: [
        { id: "img1", position: "0" },
        { id: "img2", position: "1" },
      ],
    })

    // Test that the generated query uses indices format
    expect(complexQuery).toContain("images%5B0%5D")
    expect(complexQuery).toContain("images%5B1%5D")
  })

  it("handles deeply nested complex structures", () => {
    const deeplyNested = {
      images: [
        { id: "img1", position: { foo: [1, 2, 3] } },
        { id: "img2", position: { bar: [1, { a: "hi" }] } },
      ],
    }

    const query = toQueryString(deeplyNested)
    const parsed = parse(query, { arrayLimit: 1000 })

    expect(parsed).toEqual({
      images: [
        { id: "img1", position: { foo: ["1", "2", "3"] } },
        { id: "img2", position: { bar: ["1", { a: "hi" }] } },
      ],
    })
  })

  it("keeps `null` in the body, but drops an empty array entirely (ljharb/qs#362)", () => {
    const nullKey = toKey("itinerary_stop/stop-id", { opening_hours: null })
    const { body: nullBody } = constructUrlAndParams("PUT", nullKey)
    expect(nullBody).toEqual({ opening_hours: null })

    const emptyArrayKey = toKey("itinerary_stop/stop-id", {
      opening_hours: [],
    })
    const { body: emptyArrayBody } = constructUrlAndParams("PUT", emptyArrayKey)
    expect(emptyArrayBody).toBeUndefined()
  })
})
