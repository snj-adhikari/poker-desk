import { test, expect } from "@playwright/test"

test("landing shows the title and a sign-in entry", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Poker Arena" })).toBeVisible()
  await expect(
    page
      .getByRole("main")
      .getByText(/^(Sign in|Continue with .+)$/)
      .first(),
  ).toBeVisible()
})

test("theme picker sets data-theme on html and persists", async ({ page }) => {
  await page.goto("/")
  await page.getByLabel("Theme").selectOption("felt")
  await expect(page.locator("html")).toHaveAttribute("data-theme", "felt")
  await page.reload()
  await expect(page.locator("html")).toHaveAttribute("data-theme", "felt")
})

test("mode toggle flips data-mode", async ({ page }) => {
  await page.goto("/")
  const html = page.locator("html")
  const before = await html.getAttribute("data-mode")
  await page
    .getByRole("button", { name: /switch to (light|dark) mode/i })
    .click()
  await expect(html).not.toHaveAttribute("data-mode", before ?? "")
})

test("design system page renders", async ({ page }) => {
  await page.goto("/design-system")
  await expect(
    page.getByRole("heading", { name: "Design system", level: 1 }),
  ).toBeVisible()
})
