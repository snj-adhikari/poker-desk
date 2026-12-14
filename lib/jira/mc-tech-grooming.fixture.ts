type Row = [string, string, boolean, number, string, string?]

const rows: Row[] = [
  ["MC-82", "Story", false, 0, "done"],
  ["MC-167", "Task", false, 0, "done"],
  ["MC-168", "Task", false, 0, "done"],
  ["MC-375", "Story", false, 0, "done"],
  ["MC-377", "Story", false, 0, "done"],
  ["MC-402", "Bug", false, 0, "done"],
  ["MC-1860", "Bug", false, 0, "new"],
  ["MC-564", "Task", false, 0, "done"],
  ["MC-527", "Task", false, 0, "done"],
  ["MC-528", "Task", false, 0, "done"],
  ["MC-529", "Task", false, 0, "done"],
  ["MC-530", "Task", false, 0, "done"],
  ["MC-531", "Task", false, 0, "done"],
  ["MC-565", "Task", false, 0, "done"],
  ["MC-1261", "Bug", false, 0, "done"],
  ["MC-1343", "Epic", false, 1, "indeterminate"],
  ["MC-1389", "Bug", false, 0, "done"],
  ["MC-1437", "Bug", false, 0, "done"],
  ["MC-1273", "Story", false, 0, "new"],
  ["MC-1594", "Bug", false, 0, "done"],
  ["MC-1595", "Bug", false, 0, "done"],
  ["MC-2244", "Bug", false, 0, "new"],
  ["MC-2293", "Story", false, 0, "new"],
  ["MC-2297", "Story", false, 0, "new"],
  ["MC-2370", "Bug", false, 0, "new"],
  ["MC-2371", "Dev subtask", true, -1, "new", "MC-2370"],
  ["MC-2372", "QA subtask", true, -1, "new", "MC-2370"],
]

export const MC_TECH_GROOMING_EXPECTED = [
  "MC-1860",
  "MC-1273",
  "MC-2244",
  "MC-2293",
  "MC-2297",
  "MC-2370",
]

export const mcTechGrooming = rows.map(
  ([key, type, subtask, hierarchyLevel, category, parent]) => ({
    key,
    fields: {
      summary: `${key} summary`,
      issuetype: { name: type, subtask, hierarchyLevel },
      status: {
        name: category === "done" ? "Wontfix" : "To Do",
        statusCategory: { key: category },
      },
      ...(parent ? { parent: { key: parent } } : {}),
      ...(key === "MC-2370"
        ? {
            subtasks: [
              {
                key: "MC-2371",
                fields: {
                  summary: "Dev",
                  issuetype: { name: "Dev subtask" },
                  status: { name: "To Do", statusCategory: { key: "new" } },
                },
              },
              {
                key: "MC-2372",
                fields: {
                  summary: "QA",
                  issuetype: { name: "QA subtask" },
                  status: { name: "To Do", statusCategory: { key: "new" } },
                },
              },
              {
                key: "MC-2373",
                fields: {
                  summary: "Defect",
                  issuetype: { name: "Defect subtask" },
                  status: { name: "Done", statusCategory: { key: "done" } },
                },
              },
            ],
          }
        : {}),
    },
  }),
)
