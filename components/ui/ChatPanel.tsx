"use client"

import clsx from "clsx"
import { MessageCircle, Spade } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"

import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { MAX_LENGTH, type ChatMessage } from "@/lib/chat/message"
import utilStyles from "@/styles/utilities.module.css"
import styles from "./ChatPanel.module.css"

interface ChatPanelProps {
  messages: ChatMessage[]
  currentUserId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  unread?: number
  unavailable?: boolean
  onSend: (body: string) => Promise<boolean>
}

const clock = new Intl.DateTimeFormat("en-AU", {
  hour: "numeric",
  minute: "2-digit",
})

export function ChatPanel({
  messages,
  currentUserId,
  open,
  onOpenChange,
  unread = 0,
  unavailable,
  onSend,
}: ChatPanelProps) {
  const panelId = useId()
  const list = useRef<HTMLUListElement>(null)
  const stick = useRef(true)
  const [draft, setDraft] = useState("")

  useEffect(() => {
    const el = list.current
    if (open && el && stick.current) el.scrollTop = el.scrollHeight
  }, [open, messages.length])

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = draft.trim()
    if (!body || unavailable) return
    setDraft("")
    stick.current = true
    if (!(await onSend(body))) setDraft((current) => current || body)
  }

  return (
    <section
      className={clsx(styles.root, open && styles.rootOpen)}
      aria-label="Table chat"
    >
      {open && (
        <div id={panelId} className={styles.panel}>
          <ul
            ref={list}
            className={styles.list}
            role="log"
            aria-live="polite"
            aria-label="Messages"
            onScroll={(e) => {
              const el = e.currentTarget
              stick.current =
                el.scrollHeight - el.scrollTop - el.clientHeight < 64
            }}
          >
            {messages.length === 0 && (
              <li className={styles.empty}>
                {unavailable ? "Chat is offline." : "No messages yet."}
              </li>
            )}
            {messages.map((message) => (
              <ChatItem
                key={message.id}
                message={message}
                mine={message.userId === currentUserId}
              />
            ))}
          </ul>
          <form className={styles.form} onSubmit={submit}>
            <input
              className={styles.input}
              aria-label="Message"
              placeholder="Message the table"
              maxLength={MAX_LENGTH}
              autoComplete="off"
              enterKeyHint="send"
              disabled={unavailable}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button type="submit" disabled={unavailable || !draft.trim()}>
              Send
            </Button>
          </form>
        </div>
      )}
      <button
        type="button"
        className={clsx(styles.toggle, utilStyles.focusRing)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => onOpenChange(!open)}
      >
        <MessageCircle size={18} aria-hidden="true" />
        <span>{open ? "Hide chat" : "Chat"}</span>
        {!open && unread > 0 && (
          <span className={styles.badge} aria-label={`${unread} unread`}>
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
    </section>
  )
}

function ChatItem({ message, mine }: { message: ChatMessage; mine: boolean }) {
  const time = (
    <time dateTime={new Date(message.at).toISOString()}>
      {clock.format(message.at)}
    </time>
  )
  if (message.kind === "bot")
    return (
      <li className={styles.bot}>
        <span className={styles.botIcon} aria-hidden="true">
          <Spade size={16} />
        </span>
        <div className={styles.botBody}>
          <p className={styles.meta}>
            <span className={styles.name}>{message.name}</span>
            <Badge>Bot</Badge>
            {time}
          </p>
          <p className={styles.text}>{message.body}</p>
        </div>
      </li>
    )
  return (
    <li className={clsx(styles.item, mine && styles.mine)}>
      <Avatar seed={message.seed ?? message.name} style={message.style} />
      <div className={styles.bubble}>
        <p className={styles.meta}>
          <span className={styles.name}>{mine ? "You" : message.name}</span>
          {time}
        </p>
        <p className={styles.text}>{message.body}</p>
      </div>
    </li>
  )
}
