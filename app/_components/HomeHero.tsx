import { PlayingCard } from "@/components/ui/PlayingCard"
import type { SocialProvider } from "@/lib/auth"
import { RoomEntry } from "./RoomEntry"
import { SignInButtons } from "./SignInButtons"
import styles from "../page.module.css"

export function HomeHero({
  name,
  providers,
  spaces = [],
  preview = false,
}: {
  name?: string
  providers: SocialProvider[]
  spaces?: { slug: string }[]
  preview?: boolean
}) {
  const signedIn = name !== undefined
  const Container = preview ? "div" : "main"

  return (
    <Container className={styles.hero}>
      <div className={styles.table} aria-hidden="true">
        <div className={styles.cards}>
          <PlayingCard value="3" size="md" />
          <PlayingCard value="5" size="lg" />
          <PlayingCard value="8" size="md" />
        </div>
      </div>
      <h1 className={styles.title}>
        {signedIn
          ? name
            ? `Welcome back, ${name}`
            : "Welcome back"
          : "Bring your team to the table"}
      </h1>
      <p className={styles.lede}>
        {signedIn
          ? "Ready for another round? Create a room or join your team."
          : "Pick a card, reveal together, and turn estimates into a conversation."}
      </p>
      <RoomEntry spaces={spaces} />
      {!signedIn && (
        <div className={styles.signIn}>
          <p>Or sign in to keep your rooms</p>
          <SignInButtons
            providers={providers}
            appearance="icons"
            preview={preview}
          />
        </div>
      )}
    </Container>
  )
}
