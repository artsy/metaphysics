import { runAuthenticatedQuery, runQuery } from "schema/v2/test/utils"

describe("emailMessage", () => {
  const query = `{
    emailMessage(id: "message-1") {
      internalID
      direction
      contentVisible
      subject
      bodyHTML
      bodyText
      bodyWithheld
      bodyPurgedAt
      labels
      participants { role address }
    }
  }`

  it("loads the message and returns its content", async () => {
    const emailMessageLoader = jest.fn().mockResolvedValue({
      id: "message-1",
      direction: "inbound",
      subject: "The show",
      body_html: "<p>Hello</p>",
      body_text: "Hello",
      body_withheld: false,
      body_purged_at: null,
      labels: ["INBOX"],
      participants: [{ id: "p1", role: "bcc", address: "a@example.com" }],
    })

    const result = await runAuthenticatedQuery(query, { emailMessageLoader })

    expect(emailMessageLoader).toHaveBeenCalledWith("message-1")
    expect(result.emailMessage).toEqual({
      internalID: "message-1",
      direction: "INBOUND",
      contentVisible: true,
      subject: "The show",
      bodyHTML: "<p>Hello</p>",
      bodyText: "Hello",
      bodyWithheld: false,
      bodyPurgedAt: null,
      labels: ["INBOX"],
      participants: [{ role: "BCC", address: "a@example.com" }],
    })
  })

  it("returns null bodies when they were withheld", async () => {
    const emailMessageLoader = jest.fn().mockResolvedValue({
      id: "message-1",
      body_html: null,
      body_text: null,
      body_withheld: true,
    })

    const result = await runAuthenticatedQuery(query, { emailMessageLoader })

    expect(result.emailMessage).toMatchObject({
      bodyHTML: null,
      bodyText: null,
      bodyWithheld: true,
    })
  })

  it("propagates the upstream error, such as a 403", async () => {
    const emailMessageLoader = jest
      .fn()
      .mockRejectedValue(new Error("Unauthorized"))

    await expect(
      runAuthenticatedQuery(query, { emailMessageLoader })
    ).rejects.toThrow("Unauthorized")
  })

  it("returns null when not authenticated", async () => {
    const result = await runQuery(query, {})
    expect(result.emailMessage).toBeNull()
  })
})
