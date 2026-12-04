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
