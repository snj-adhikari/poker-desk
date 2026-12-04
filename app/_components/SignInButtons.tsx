"use client"

import { Button } from "@/components/ui/Button"
import { toast } from "@/components/ui/Toast"
import styles from "./SignInButtons.module.css"

const PROVIDERS = ["Google", "GitHub", "Microsoft", "Atlassian"] as const

export function SignInButtons() {
  return (
    <div className={styles.list}>
      {PROVIDERS.map((p) => (
        <Button
          key={p}
          variant="secondary"
          size="lg"
          onClick={() =>
            toast(`Sign in with ${p} is coming in the next release`)
          }
        >
          Continue with {p}
        </Button>
      ))}
    </div>
  )
}
