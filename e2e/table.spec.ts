import { expect, test } from "@playwright/test"

test("design system previews ticket-free estimation", async ({ page }) => {
  await page.goto("/design-system")
  const preview = page.getByRole("region", { name: "Open estimation preview" })
  await expect(preview.getByText("No ticket needed")).toBeVisible()
  await expect(
    preview.getByRole("region", { name: "Table", exact: true }),
  ).toBeVisible()
})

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

  const dimmed = page
    .locator("label", {
      has: page.getByRole("radio", { name: /^Moon, 16 hours/ }),
    })
    .first()
  const opacity = await dimmed.evaluate((el) =>
    Number(getComputedStyle(el).opacity),
  )
  expect(opacity).toBeGreaterThanOrEqual(0.8)
})

test("eight seats fit the design table without overlapping", async ({
  page,
}) => {
  await page.goto("/design-system")
  const seats = page
    .getByRole("region", { name: "Table", exact: true })
    .first()
    .getByRole("listitem")
  await expect(seats).toHaveCount(8)
  for (const width of [641, 1100, 1440]) {
    await page.setViewportSize({ width, height: 900 })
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
  }
})

for (const path of ["/s/harbour-squad/t/sprint-42", "/design-system"]) {
  test(`ticket sits beside the table on desktop and stacks on mobile: ${path}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(path)
    const ticket = page.getByRole("region", { name: /^Ticket / }).first()
    const table = page
      .getByRole("region", { name: "Table", exact: true })
      .first()
    await expect(ticket).toBeVisible()
    await expect(table).toBeVisible()
    const desktopTicket = await ticket.boundingBox()
    const desktopTable = await table.boundingBox()
    expect(desktopTicket!.x + desktopTicket!.width).toBeLessThanOrEqual(
      desktopTable!.x,
    )
    expect(desktopTicket!.y).toBeLessThan(
      desktopTable!.y + desktopTable!.height,
    )

    await page.setViewportSize({ width: 320, height: 900 })
    const mobileTicket = await ticket.boundingBox()
    const mobileTable = await table.boundingBox()
    expect(mobileTicket!.y + mobileTicket!.height).toBeLessThanOrEqual(
      mobileTable!.y,
    )
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320)
  })
}
