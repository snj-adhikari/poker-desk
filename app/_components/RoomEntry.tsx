"use client"

import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Modal } from "@/components/ui/Modal"
import styles from "../page.module.css"

export function roomPath(value: string, origin: string): string | undefined {
  try {
    const url = new URL(value, origin)
    if (url.origin !== origin || !/^\/r\/[^/]+$/.test(url.pathname)) return
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return
  }
}

export function RoomEntry({ spaces = [] }: { spaces?: { slug: string }[] }) {
  const [open, setOpen] = useState(false)
  const [roomLink, setRoomLink] = useState("")
  const [error, setError] = useState<string>()

  function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const path = roomPath(roomLink.trim(), window.location.origin)
    if (!path) {
      setError("Paste a Poker Arena room link")
      return
    }
    window.location.assign(path)
  }

  return (
    <>
      <div className={styles.actions}>
        <Button href="/create-table" size="lg">
          Create room
        </Button>
        <Button variant="secondary" size="lg" onClick={() => setOpen(true)}>
          Join room
        </Button>
        {spaces.length > 0 && (
          <Button
            href={spaces.length === 1 ? `/s/${spaces[0].slug}` : "/spaces"}
            variant="ghost"
            size="lg"
          >
            My spaces ({spaces.length})
          </Button>
        )}
      </div>
      <Modal open={open} title="Join a room" onClose={() => setOpen(false)}>
        <form className={styles.joinForm} onSubmit={join}>
          <Input
            label="Room link"
            name="roomLink"
            type="url"
            autoFocus
            required
            value={roomLink}
            onChange={(event) => {
              setRoomLink(event.target.value)
              setError(undefined)
            }}
            placeholder="https://poker-desk-pi.vercel.app/r/..."
            error={error}
          />
          <Button type="submit">Join room</Button>
        </form>
      </Modal>
    </>
  )
}
