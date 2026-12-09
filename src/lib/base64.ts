export const base64 = (str: string) =>
  Buffer.from(str, "utf-8").toString("base64")
