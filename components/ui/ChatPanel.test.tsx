import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"

import type { ChatMessage } from "@/lib/chat/message"
import { ChatPanel } from "./ChatPanel"

afterEach(cleanup)

const messages: ChatMessage[] = [
  {
    id: "1",
    kind: "user",
    userId: "u2",
    name: "Raj",
    body: "<b>hi</b>",
    at: 1_700_000_000_000,
  },
  {
    id: "2",
    kind: "user",
    userId: "me",
    name: "Ana",
    body: "hello",
    at: 1_700_000_060_000,
  },
  {
    id: "3",
    kind: "bot",
    name: "Dealer",
    body: "Cards revealed. Max 8, min 2.",
    at: 1_700_000_120_000,
  },
]

function setup(props: Partial<React.ComponentProps<typeof ChatPanel>> = {}) {
  const onSend = vi.fn(async () => true)
  const onOpenChange = vi.fn()
  render(
    <ChatPanel
      messages={messages}
      currentUserId="me"
      open
      onOpenChange={onOpenChange}
      onSend={onSend}
      {...props}
    />,
  )
  return { onSend, onOpenChange }
}

it("renders message text as text, never as HTML", () => {
  const { container } = render(
    <ChatPanel
      messages={[
        {
          ...messages[0],
          body: '<img src=x onerror="alert(1)"><script>x</script>',
        },
      ]}
      currentUserId="me"
      open
      onOpenChange={() => {}}
      onSend={async () => true}
    />,
  )
  expect(container.querySelector("img[src='x']")).toBeNull()
  expect(container.querySelector("script")).toBeNull()
  expect(screen.getByText(/onerror/)).toBeInTheDocument()
})

it("shows sender name and time, and aligns your own messages differently", () => {
  setup()
  expect(screen.getByText("Raj")).toBeInTheDocument()
  expect(screen.getByText("You")).toBeInTheDocument()
  const others = screen.getByText("<b>hi</b>").closest("li")!
  const mine = screen.getByText("hello").closest("li")!
  expect(mine.className).toContain("mine")
  expect(others.className).not.toContain("mine")
  expect(mine.querySelector("time")).toHaveAttribute("datetime")
})

it("labels Dealer bot lines clearly", () => {
  setup()
  const line = screen.getByText("Cards revealed. Max 8, min 2.").closest("li")!
  expect(line).toHaveTextContent("Dealer")
  expect(line).toHaveTextContent("Bot")
})

it("submits trimmed text from the form, clears the box and caps input at 500 characters", async () => {
  const { onSend } = setup()
  const input = screen.getByLabelText("Message")
  expect(input).toHaveAttribute("maxlength", "500")
  expect(input.closest("form")).toContainElement(
    screen.getByRole("button", { name: "Send" }),
  )
  fireEvent.change(input, { target: { value: "  ship it " } })
  fireEvent.submit(input.closest("form")!)
  await waitFor(() => expect(input).toHaveValue(""))
  expect(onSend).toHaveBeenCalledExactlyOnceWith("ship it")
})

it("restores the draft when sending fails", async () => {
  const onSend = vi.fn(async () => false)
  setup({ onSend })
  const input = screen.getByLabelText("Message")
  fireEvent.change(input, { target: { value: "retry me" } })
  fireEvent.submit(input.closest("form")!)
  await waitFor(() => expect(onSend).toHaveBeenCalled())
  await waitFor(() => expect(input).toHaveValue("retry me"))
})

it("shows an unread badge only while collapsed", () => {
  const { onOpenChange } = setup({ open: false, unread: 3 })
  expect(screen.queryByLabelText("Message")).toBeNull()
  const toggle = screen.getByRole("button", { name: /chat/i })
  expect(toggle).toHaveAttribute("aria-expanded", "false")
  expect(screen.getByLabelText("3 unread")).toBeInTheDocument()
  fireEvent.click(toggle)
  expect(onOpenChange).toHaveBeenCalledWith(true)
})

it("disables input when chat is offline", () => {
  setup({ messages: [], unavailable: true })
  expect(screen.getByLabelText("Message")).toBeDisabled()
  expect(screen.getByText("Chat is offline.")).toBeInTheDocument()
})
