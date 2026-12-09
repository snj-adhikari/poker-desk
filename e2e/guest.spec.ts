import { expect, test } from "@playwright/test"
import postgres from "postgres"

test("guests can estimate without a ticket and start another estimate", async ({
  browser,
  page,
}) => {
  test.setTimeout(60_000)
  const databaseUrl = process.env.GUEST_E2E_DATABASE_URL
  if (!databaseUrl) {
    test.skip(true, "Requires an isolated guest-flow test database")
    return
  }
  const parsedUrl = new URL(databaseUrl)
  if (
    !["localhost", "127.0.0.1", "::1", "[::1]"].includes(parsedUrl.hostname) ||
    parsedUrl.pathname !== "/poker_guest_e2e"
  ) {
    throw new Error("Guest flow tests require a local poker_guest_e2e database")
  }
  await page.goto("/")
  await page.getByRole("link", { name: "Create room" }).click()
  await page.getByLabel("Your name").fill("Dealer")
  await page.getByLabel("Table name").fill("Open estimates")
  await page.getByRole("button", { name: "Create table" }).click()
  await expect(page.getByText("No ticket needed")).toBeVisible()
  await page
    .locator("label", {
      has: page.getByRole("radio", { name: "3 hours", exact: true }),
    })
    .click()
  await page.getByRole("button", { name: "Create public link" }).click()
  const link = await page.getByLabel("Table link").inputValue()
  const guestContext = await browser.newContext()
  const guest = await guestContext.newPage()
  await guest.goto(link)
  await guest.getByLabel("Display name").fill("Player")
  await guest.getByRole("button", { name: "Join table" }).click()
  await guest
    .locator("label", {
      has: guest.getByRole("radio", { name: "5 hours", exact: true }),
    })
    .click()
  await page.reload()
  const playerSeat = page
    .getByRole("region", { name: "Table", exact: true })
    .getByRole("listitem")
    .filter({ hasText: "Player" })
  await expect(playerSeat.getByText("Voted", { exact: true })).toBeVisible()
  await expect(playerSeat.getByText("5", { exact: true })).toHaveCount(0)
  await page.getByRole("button", { name: "Reveal cards" }).click()
  await expect(playerSeat.getByText("5", { exact: true })).toBeVisible()
  await guest.reload()
  await guest
    .locator("label", {
      has: guest.getByRole("radio", { name: "8 hours", exact: true }),
    })
    .click()
  await page.reload()
  await expect(page.getByRole("button", { name: "Reveal cards" })).toBeVisible()
  await expect(playerSeat.getByText("Voted", { exact: true })).toBeVisible()
  await guestContext.close()
})

test("a guest can create and share a table as its dealer", async ({
  browser,
  page,
}) => {
  test.setTimeout(60_000)
  const databaseUrl = process.env.GUEST_E2E_DATABASE_URL
  if (!databaseUrl) {
    test.skip(true, "Requires an isolated guest-flow test database")
    return
  }
  const parsedUrl = new URL(databaseUrl)
  if (
    !["localhost", "127.0.0.1", "::1", "[::1]"].includes(parsedUrl.hostname) ||
    parsedUrl.pathname !== "/poker_guest_e2e"
  ) {
    throw new Error("Guest flow tests require a local poker_guest_e2e database")
  }
  await page.goto("/")
  await page.getByRole("link", { name: "Create a table" }).click()
  await page.getByLabel("Your name").fill("Guest dealer")
  await page.getByLabel("Table name").fill("Planning table")
  await page.getByRole("button", { name: "Create table" }).click()
  await expect(page).toHaveURL(/\/s\/[^/]+\/t\/[^/]+$/, { timeout: 20_000 })
  await expect(
    page.getByRole("heading", { name: "Planning table" }),
  ).toBeVisible()
  const tableUrl = page.url()
  await page.getByLabel("Title").fill("Estimate this work")
  await page.getByRole("button", { name: "Add ticket" }).click()
  await expect(page.getByText("Estimate this work").first()).toBeVisible()
  await page.getByRole("button", { name: "Start voting" }).click()
  await expect(page.getByRole("button", { name: "Reveal cards" })).toBeVisible()
  await page.getByRole("button", { name: "Create public link" }).click()
  const link = await page.getByLabel("Table link").inputValue()
  expect(link).toContain("/r/")
  await page.reload()
  await expect(
    page.getByRole("heading", { name: "Planning table" }),
  ).toBeVisible()

  const guestContext = await browser.newContext()
  const guest = await guestContext.newPage()
  await guest.goto(link)
  await guest.getByLabel("Display name").fill("Another guest")
  await guest.getByRole("button", { name: "Join table" }).click()
  await expect(
    guest.getByRole("heading", { name: "Planning table" }),
  ).toBeVisible()
  await expect(
    guest.getByRole("button", { name: "Create public link" }),
  ).toHaveCount(0)
  await guest
    .locator("label", {
      has: guest.getByRole("radio", { name: "5 hours", exact: true }),
    })
    .click()
  await page.reload()
  await page.getByRole("button", { name: "Reveal cards" }).click()
  await expect(
    page.getByText("Revealed", { exact: true }).first(),
  ).toBeVisible()

  await page.getByRole("button", { name: "Create public link" }).click()
  await expect(page.getByLabel("Table link")).not.toHaveValue(link)
  expect((await guest.goto(tableUrl))?.status()).toBe(404)
  await page.reload()
  await expect(
    page.getByRole("heading", { name: "Planning table" }),
  ).toBeVisible()

  await page.goto("/sign-up")
  await page.getByLabel("Name", { exact: true }).fill("Registered dealer")
  await page.getByLabel("Email").fill("guest-dealer@example.test")
  await page.getByLabel("Password").fill("local-test-password")
  await page.getByRole("button", { name: "Create account" }).click()
  await expect(page).toHaveURL("/", { timeout: 20_000 })
  await page.goto(tableUrl)
  await expect(
    page.getByRole("button", { name: "Create public link" }),
  ).toBeVisible()
  await guestContext.close()
})

test("public link joins a table without granting space or invite-only access", async ({
  browser,
  page,
}) => {
  test.setTimeout(60_000)
  const databaseUrl = process.env.GUEST_E2E_DATABASE_URL
  if (!databaseUrl) {
    test.skip(true, "Requires an isolated guest-flow test database")
    return
  }
  const parsedUrl = new URL(databaseUrl)
  if (
    !["localhost", "127.0.0.1", "::1", "[::1]"].includes(parsedUrl.hostname) ||
    parsedUrl.pathname !== "/poker_guest_e2e"
  ) {
    throw new Error("Guest flow tests require a local poker_guest_e2e database")
  }
  const sql = postgres(databaseUrl, { prepare: false })
  const signup = await page.request.post("/api/auth/sign-up/email", {
    data: {
      name: "Dealer",
      email: "dealer@example.test",
      password: "local-test-password",
    },
  })
  expect(signup.ok()).toBe(true)
  const { user } = await signup.json()

  await sql`insert into "user" (id, name, email) values ('private-member', 'Private Member', 'private@example.test')`
  await sql`insert into space (id, name, slug, unit, deck, created_by)
    values ('guest-space', 'Test space', 'guest-space', 'points', '["1","2","3","5"]', ${user.id})`
  await sql`insert into space_member (space_id, user_id, role)
    values ('guest-space', ${user.id}, 'admin'), ('guest-space', 'private-member', 'member')`
  await sql`insert into poker_table (id, space_id, name, dealer_id)
    values ('guest-table', 'guest-space', 'Guest table', ${user.id}),
           ('private-table', 'guest-space', 'Private table', ${user.id})`
  await sql`insert into ticket (id, table_id, title, description, "order") values ('00000000-0000-4000-8000-000000000002', 'guest-table', 'Test ticket', 'Original context', 1)`
  await sql`insert into round (id, ticket_id, n) values ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 1)`

  await page.goto("/s/guest-space/t/guest-table")
  await page.getByText("Ticket details", { exact: true }).click()
  await expect(page.getByText("Original context")).toBeVisible()
  await page.getByRole("button", { name: "Edit ticket" }).click()
  const editForm = page.locator("form").filter({
    has: page.getByRole("button", { name: "Save ticket" }),
  })
  await editForm.getByLabel("Details (optional)").fill("Updated context")
  await editForm.getByRole("button", { name: "Save ticket" }).click()
  await expect
    .poll(
      async () =>
        (
          await sql`select description from ticket where id = '00000000-0000-4000-8000-000000000002'`
        )[0].description,
    )
    .toBe("Updated context")
  await page.getByRole("button", { name: "Create public link" }).click()
  const oldLink = await page.getByLabel("Table link").inputValue()
  expect(oldLink).toContain("/r/")

  const guestContext = await browser.newContext({
    baseURL: new URL(page.url()).origin,
  })
  const guest = await guestContext.newPage()
  await guest.goto(oldLink)
  await guest.getByLabel("Display name").fill("A")
  await guest.getByRole("button", { name: "Join table" }).click()
  await expect(guest).toHaveURL(oldLink)
  await guest.getByLabel("Display name").fill("Alex")
  await guest.getByRole("button", { name: "Join table" }).click()
  await expect(guest).toHaveURL(/\/s\/guest-space\/t\/guest-table$/)
  await expect(
    guest.getByRole("heading", { name: "Guest table" }),
  ).toBeVisible()
  await guest.getByText("Ticket details", { exact: true }).click()
  await expect(guest.getByText("Updated context")).toBeVisible()
  await expect(guest.getByText("Private Member")).toHaveCount(0)
  await expect(guest.getByRole("button", { name: "Reveal cards" })).toHaveCount(
    0,
  )
  await guest
    .locator("label", {
      has: guest.getByRole("radio", { name: "5 points", exact: true }),
    })
    .click()
  await expect
    .poll(
      async () =>
        (
          await sql`select count(*)::int as n from vote where round_id = '00000000-0000-4000-8000-000000000001'`
        )[0].n,
    )
    .toBe(1)

  const forbidden = await guest.goto("/s/guest-space/t/private-table")
  expect(forbidden?.status()).toBe(404)
  await guest.goto("/s/guest-space")
  await expect(guest).toHaveURL(/\/sign-in/)

  const memberContext = await browser.newContext({
    baseURL: new URL(page.url()).origin,
  })
  const member = await memberContext.newPage()
  const otherSignup = await member.request.post("/api/auth/sign-up/email", {
    data: {
      name: "Visitor",
      email: "visitor@example.test",
      password: "local-test-password",
    },
  })
  expect(otherSignup.ok()).toBe(true)
  await member.goto(oldLink)
  await expect(member.getByLabel("Display name")).toHaveCount(0)
  await member.getByRole("button", { name: "Join table" }).click()
  await expect(member).toHaveURL(/\/s\/guest-space\/t\/guest-table$/)
  await expect(member.getByText("Private Member")).toHaveCount(0)

  await page.reload()
  await expect(page.getByText("Alex").first()).toBeVisible()
  await page.getByRole("button", { name: "Create public link" }).click()
  await expect(page.getByLabel("Table link")).not.toHaveValue(oldLink)
  const revoked = await guest.goto("/s/guest-space/t/guest-table")
  expect(revoked?.status()).toBe(404)

  await memberContext.close()
  await guestContext.close()
  await sql.end()
})
