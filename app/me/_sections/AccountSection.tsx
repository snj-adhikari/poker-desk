import { AvatarPicker } from "../AvatarPicker"
import { ConnectAtlassian } from "../ConnectAtlassian"
import { DisplayNameForm } from "../DisplayNameForm"
import styles from "../me.module.css"

interface AccountSectionProps {
  profile: { name: string; seed: string; style: string | null }
  providers: string[]
  atlassianAvailable: boolean
  justLinked: boolean
}

const PROVIDER_LABELS: Record<string, string> = {
  google: "Google",
  atlassian: "Atlassian",
  credential: "Email and password",
}

export function AccountSection({
  profile,
  providers,
  atlassianAvailable,
  justLinked,
}: AccountSectionProps) {
  const atlassianLinked = providers.includes("atlassian") || justLinked
  return (
    <>
      <div className={styles.card}>
        <DisplayNameForm currentName={profile.name} />
      </div>
      <div className={styles.card}>
        <AvatarPicker
          name={profile.name}
          seed={profile.seed}
          style={profile.style}
        />
      </div>
      <div className={styles.card}>
        <section aria-labelledby="linked-accounts">
          <h2 id="linked-accounts">Linked accounts</h2>
          {providers.length ? (
            <ul className={styles.rooms}>
              {providers.map((p) => (
                <li key={p} className={styles.room}>
                  {PROVIDER_LABELS[p] ?? p}
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>No linked accounts yet.</p>
          )}
        </section>
        {justLinked && <p role="status">Atlassian connected</p>}
        {atlassianAvailable && (
          <ConnectAtlassian isConnected={atlassianLinked} />
        )}
      </div>
    </>
  )
}
