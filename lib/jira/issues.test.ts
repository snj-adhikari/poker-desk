import { describe, expect, it } from "vitest"
import {
  descriptionPreview,
  isJiraIssueUrl,
  issueUrl,
  jiraSiteOrigin,
  subtasksOf,
  topLevel,
} from "./issues"
import {
  MC_TECH_GROOMING_EXPECTED,
  mcTechGrooming,
} from "./mc-tech-grooming.fixture"

const issue = (key: string, type: string, extra = {}, subtask?: boolean) => ({
  key,
  fields: { issuetype: { name: type, subtask }, ...extra },
})

describe("topLevel", () => {
  it("keeps only Story, Task and Bug and drops every subtask", () => {
    const all = [
      issue("A-1", "Story"),
      issue("A-2", "task"),
      issue("A-3", "Bug"),
      issue("A-4", "Epic"),
      issue("A-5", "Dev subtask", {}, true),
      issue("A-6", "QA subtask"),
      issue("A-7", "Task", {}, true),
      { key: "A-8", fields: {} },
    ]
    expect(topLevel(all).map((i) => i.key)).toEqual(["A-1", "A-2", "A-3"])
  })
})

describe("subtasksOf", () => {
  it("merges parent subtasks with child issues in the result, deduplicated", () => {
    const parent = issue("A-1", "Story", {
      subtasks: [
        { key: "A-2", fields: { summary: "Dev", status: { name: "Done" } } },
      ],
    })
    const all = [
      parent,
      issue("A-2", "Dev subtask", { parent: { key: "A-1" } }, true),
      issue(
        "A-3",
        "QA subtask",
        { parent: { key: "A-1" }, summary: "QA" },
        true,
      ),
      issue("A-4", "QA subtask", { parent: { key: "A-9" } }, true),
    ]
    expect(subtasksOf(parent, all)).toEqual([
      { key: "A-2", title: "Dev", status: "Done", type: null },
      { key: "A-3", title: "QA", status: null, type: "QA subtask" },
    ])
  })
})

describe("descriptionPreview", () => {
  it("flattens ADF to text and never keeps markup as HTML", () => {
    const adf = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Hello " },
            { type: "mention", attrs: { text: "@sam" } },
            { type: "hardBreak" },
            { type: "text", text: "<script>x</script>" },
          ],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "item" }],
                },
              ],
            },
          ],
        },
      ],
    }
    expect(descriptionPreview(adf)).toBe("Hello @sam <script>x</script> item")
  })

  it("accepts plain strings, collapses whitespace and strips control chars", () => {
    expect(descriptionPreview("a\n\n  b\u0000c")).toBe("a b c")
  })

  it("truncates to about 160 characters with an ellipsis", () => {
    const out = descriptionPreview("x".repeat(500))!
    expect(Array.from(out)).toHaveLength(161)
    expect(out.endsWith("…")).toBe(true)
  })

  it("returns null for empty, malformed or non-text input", () => {
    for (const v of [
      null,
      undefined,
      5,
      {},
      { type: "doc", content: "no" },
      "  ",
    ])
      expect(descriptionPreview(v)).toBeNull()
  })

  it("survives deeply nested documents", () => {
    let node: unknown = { type: "text", text: "deep" }
    for (let i = 0; i < 5000; i++) node = { type: "paragraph", content: [node] }
    expect(() => descriptionPreview(node)).not.toThrow()
  })
})

describe("site and issue urls", () => {
  it("accepts only https atlassian.net origins", () => {
    expect(jiraSiteOrigin("https://team.atlassian.net")).toBe(
      "https://team.atlassian.net",
    )
    for (const bad of [
      "http://team.atlassian.net",
      "https://evil.example",
      "https://team.atlassian.net.evil.example",
      "https://u:p@team.atlassian.net",
      "https://team.atlassian.net:8443",
      "https://team.atlassian.net/x",
      "nope",
    ])
      expect(jiraSiteOrigin(bad)).toBeNull()
  })

  it("builds browse links and rejects bad keys or origins", () => {
    expect(issueUrl("https://t.atlassian.net", "MC-1")).toBe(
      "https://t.atlassian.net/browse/MC-1",
    )
    expect(issueUrl(null, "MC-1")).toBeNull()
    expect(issueUrl("https://t.atlassian.net", "../x")).toBeNull()
    expect(isJiraIssueUrl("https://t.atlassian.net/browse/MC-1")).toBe(true)
    expect(isJiraIssueUrl("javascript:alert(1)")).toBe(false)
    expect(isJiraIssueUrl("https://evil.example/browse/MC-1")).toBe(false)
  })
})

describe("MC Tech Grooming sprint fixture", () => {
  it("shows exactly the 6 open top-level issues and nests open subtasks with type labels", () => {
    const cards = topLevel(mcTechGrooming)
    expect(mcTechGrooming).toHaveLength(27)
    expect(cards.map((c) => c.key)).toEqual(MC_TECH_GROOMING_EXPECTED)
    const bug = cards.find((c) => c.key === "MC-2370")!
    expect(subtasksOf(bug, mcTechGrooming)).toEqual([
      { key: "MC-2371", title: "Dev", status: "To Do", type: "Dev subtask" },
      { key: "MC-2372", title: "QA", status: "To Do", type: "QA subtask" },
    ])
    for (const card of cards.filter((c) => c.key !== "MC-2370"))
      expect(subtasksOf(card, mcTechGrooming)).toEqual([])
  })

  it("drops Done, Wontfix and Epic, and subtasks of excluded parents never surface", () => {
    const done = issue("A-1", "Story", {
      status: { statusCategory: { key: "done" } },
    })
    const child = issue("A-2", "QA subtask", { parent: { key: "A-1" } }, true)
    expect(topLevel([done, child])).toEqual([])
    expect(
      topLevel([issue("A-3", "Epic", {}), issue("A-4", "Spike")]).map(
        (i) => i.key,
      ),
    ).toEqual(["A-4"])
  })
})
