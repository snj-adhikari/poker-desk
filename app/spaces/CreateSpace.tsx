"use client"

import { useState } from "react"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Modal } from "@/components/ui/Modal"
import { toast } from "@/components/ui/Toast"

export function CreateSpace() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [error, setError] = useState<string>()

  function create() {
    if (name.trim().length < 2)
      return setError("Add a space name of 2 or more characters")
    toast.success(`${name.trim()} created (demo only, not saved)`)
    setOpen(false)
    setName("")
    setError(undefined)
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>Create space</Button>
      <Modal
        open={open}
        title="Create a space"
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={create}>Create space</Button>
          </>
        }
      >
        <Input
          label="Space name"
          hint="Your team or squad"
          value={name}
          error={error}
          onChange={(e) => setName(e.target.value)}
        />
      </Modal>
    </>
  )
}
