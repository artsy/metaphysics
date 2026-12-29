import { ARTNET_ENVS, resolveArtnetEnv } from "../artnetEnv"

describe("resolveArtnetEnv", () => {
  it.each(Object.keys(ARTNET_ENVS))("accepts %s in any case", (env) => {
    for (const artnetEnv of [env, env.toLowerCase(), env.toUpperCase()]) {
      expect(resolveArtnetEnv({ artnetEnv })).toEqual(env)
    }
  })

  it("rejects an unknown env", () => {
    expect(() => resolveArtnetEnv({ artnetEnv: "dev2" })).toThrow(
      'Unknown X-Artnet-Env "dev2"'
    )
  })
})
