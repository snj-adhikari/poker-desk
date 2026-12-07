import { expect, test } from "@playwright/test"

test("demo table: pick a card, reveal, see results", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("link", { name: "Try the demo table" }).click()
  await expect(
    page.getByRole("heading", { name: "Sprint 42 planning" }),
  ).toBeVisible()

  await page
    .locator("label", {
      has: page.getByRole("radio", { name: "5 hours", exact: true }),
    })
    .click()
  await expect(page.getByText("Voted").first()).toBeVisible()

  await page.getByRole("button", { name: "Reveal cards" }).click()
  await expect(page.getByText("Median")).toBeVisible()
  await expect(page.getByRole("radio", { name: "5 hours" })).toBeDisabled()
})

test("eight seats fit the design table without overlapping", async ({
  page,
}) => {
  await page.setViewportSize({ width: 641, height: 900 })
  await page.goto("/design-system")
  const seats = page
    .getByRole("region", { name: "Table" })
    .getByRole("listitem")
  await expect(seats).toHaveCount(8)
  const boxes = await Promise.all(
    (await seats.all()).map((seat) => seat.boundingBox()),
  )
  expect(boxes.every((box) => box !== null)).toBe(true)
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i]!
    for (const b of boxes.slice(i + 1)) {
      expect(
        a.x < b!.x + b!.width &&
          a.x + a.width > b!.x &&
          a.y < b!.y + b!.height &&
          a.y + a.height > b!.y,
      ).toBe(false)
    }
  }
})
