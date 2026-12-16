import { NameForm } from "@/app/_components/NameForm"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { renameSpace } from "@/lib/spaces/actions"
import styles from "../me.module.css"

export interface ProfileSpace {
  id: string
  name: string
  slug: string
  role: "admin" | "member"
  createdBy: string | null
  memberCount: number
}

interface SpacesSectionProps {
  userId: string
  spaces: ProfileSpace[]
}

export function SpacesSection({ userId, spaces }: SpacesSectionProps) {
  return (
    <Card
      title="Spaces"
      headingId="spaces-heading"
      description="Spaces you belong to. You can rename the ones you created."
    >
      {spaces.length ? (
        <ul className={styles.rooms}>
          {spaces.map((s) => (
            <li key={s.id} className={styles.room}>
              <span className={styles.roomName}>
                <strong>{s.name}</strong>
                <span className={styles.muted}>
                  {s.memberCount} {s.memberCount === 1 ? "member" : "members"}
                </span>
              </span>
              <span className={styles.sectionHeader}>
                <Badge tone={s.role === "admin" ? "success" : "neutral"}>
                  {s.role === "admin" ? "Admin" : "Member"}
                </Badge>
                {s.createdBy === userId && (
                  <NameForm
                    rename
                    action={renameSpace.bind(null, s.slug)}
                    trigger="Rename space"
                    title="Rename space"
                    label="Space name"
                    hint="Links keep working"
                    maxLength={40}
                    defaultValue={s.name}
                  />
                )}
                <Button href={`/s/${s.slug}`} variant="secondary" size="sm">
                  Open
                </Button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.empty}>
          <p>No spaces yet. Create one for your team to start a table.</p>
          <Button href="/spaces">Go to spaces</Button>
        </div>
      )}
    </Card>
  )
}
