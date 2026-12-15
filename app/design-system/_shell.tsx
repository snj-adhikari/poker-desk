"use client"

import { useState } from "react"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Badge } from "@/components/ui/Badge"
import { ChipStack } from "@/components/ui/ChipStack"
import { Avatar } from "@/components/ui/Avatar"
import { Deck } from "@/components/ui/Deck"
import { FeltTable } from "@/components/ui/FeltTable"
import { GuestCreateCard } from "@/components/ui/GuestCreateCard"
import { GuestJoinCard } from "@/components/ui/GuestJoinCard"
import { Modal } from "@/components/ui/Modal"
import { ModeToggle } from "@/components/ui/ModeToggle"
import { OptionalTickets } from "@/components/ui/OptionalTickets"
import { TicketPanel } from "@/components/ui/TicketPanel"
import { SignInButtons } from "@/app/_components/SignInButtons"
import { HomeHero } from "@/app/_components/HomeHero"
import { NameForm } from "@/app/_components/NameForm"
import authStyles from "@/app/(auth)/auth.module.css"
import stageStyles from "@/components/ui/TableStage.module.css"
import { toast } from "@/components/ui/Toast"
import styles from "./page.module.css"

const THEMES = ["arena", "felt", "arcade", "calm"] as const
const ACCENTS = [
  "default",
  "indigo",
  "pink",
  "teal",
  "orange",
  "green",
  "blue",
] as const

type Theme = (typeof THEMES)[number]
type Accent = (typeof ACCENTS)[number]

const COLOR_TOKENS = [
  "--bg",
  "--surface",
  "--surface-2",
  "--text",
  "--muted",
  "--accent",
  "--accent-hover",
  "--accent-fg",
  "--accent-2",
  "--accent-2-fg",
  "--border",
  "--hairline",
  "--edge",
  "--focus",
  "--success",
  "--success-bg",
  "--success-fg",
  "--warning",
  "--danger",
  "--high-bg",
  "--high-fg",
  "--low-bg",
  "--low-fg",
  "--live-bg",
  "--live-fg",
]

const RADII = [
  "--radius-sm",
  "--radius-md",
  "--radius-card",
  "--radius-lg",
  "--radius-xl",
  "--radius-pill",
]

const SHADOWS = [
  "--shadow-hard",
  "--shadow-hard-sm",
  "--shadow-pressed",
  "--shadow-button",
  "--shadow-soft",
]

const SPACES = [
  "--space-1",
  "--space-2",
  "--space-3",
  "--space-4",
  "--space-5",
  "--space-6",
  "--space-7",
  "--space-8",
  "--space-9",
]

export function DevUiShell() {
  const [theme, setTheme] = useState<Theme>("arena")
  const [accent, setAccent] = useState<Accent>("default")
  const [modalOpen, setModalOpen] = useState(false)
  const [previewVote, setPreviewVote] = useState<string>()
  const [openVote, setOpenVote] = useState<string>()
  const [guestName, setGuestName] = useState("")
  const [hostName, setHostName] = useState("")
  const [guestTableName, setGuestTableName] = useState("")

  const wrapperAttrs: Record<string, string> = { "data-theme": theme }
  if (accent !== "default") wrapperAttrs["data-accent"] = accent

  return (
    <div className={styles.wrapper} {...wrapperAttrs}>
      <header className={styles.header}>
        <h1 className={styles.heading}>Design system</h1>
        <div className={styles.controls}>
          <div className={styles.controlGroup}>
            <span className={styles.controlLabel} id="theme-label">
              Theme
            </span>
            <div
              className={styles.pills}
              role="group"
              aria-labelledby="theme-label"
            >
              {THEMES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  aria-pressed={theme === t}
                  aria-label={`Theme: ${t}`}
                  className={styles.pill}
                  data-active={theme === t ? "" : undefined}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.controlGroup}>
            <span className={styles.controlLabel} id="accent-label">
              Accent
            </span>
            <div
              className={styles.pills}
              role="group"
              aria-labelledby="accent-label"
            >
              {ACCENTS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAccent(a)}
                  aria-pressed={accent === a}
                  aria-label={`Accent: ${a}`}
                  className={styles.pill}
                  data-active={accent === a ? "" : undefined}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
          <ModeToggle />
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.section} aria-labelledby="home-preview">
          <h2 className={styles.sectionHeading} id="home-preview">
            Homepage
          </h2>
          <HomeHero providers={["google", "github", "atlassian"]} preview />
          <HomeHero name="Sam" providers={[]} preview />
          <HomeHero
            name="Sam"
            providers={[]}
            spaces={[{ slug: "harbour" }, { slug: "ridge" }, { slug: "dock" }]}
            preview
          />
          <div className={styles.componentRow}>
            <h3>Harbour Squad</h3>
            <NameForm
              rename
              action={async () => ({})}
              trigger="Rename space"
              title="Rename space"
              label="Space name"
              hint="Links keep working"
              maxLength={40}
              defaultValue="Harbour Squad"
            />
          </div>
        </section>
        <section className={styles.section} aria-labelledby="auth-preview">
          <h2 className={styles.sectionHeading} id="auth-preview">
            Sign in and create account
          </h2>
          <div className={styles.componentRow}>
            <div className={authStyles.page}>
              <h3 className={authStyles.title}>Sign in</h3>
              <div className={authStyles.form}>
                <Input label="Email" type="email" />
                <Input label="Password" type="password" />
                <Button size="lg">Sign in</Button>
              </div>
              <p className={authStyles.or}>or</p>
              <SignInButtons
                providers={["google", "github", "atlassian"]}
                appearance="icons"
                preview
              />
              <div className={authStyles.links}>Create an account</div>
            </div>
            <div className={authStyles.page}>
              <h3 className={authStyles.title}>Create account</h3>
              <div className={authStyles.form}>
                <Input label="Name" />
                <Input label="Email" type="email" />
                <Input label="Password" type="password" />
                <Button size="lg">Create account</Button>
              </div>
              <p className={authStyles.or}>or</p>
              <SignInButtons
                providers={["google", "github", "atlassian"]}
                appearance="icons"
                preview
              />
              <div className={authStyles.links}>Already have an account? Sign in</div>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="table-preview">
          <h2 className={styles.sectionHeading} id="table-preview">
            Live table
          </h2>
          <div className={stageStyles.stage}>
            <TicketPanel
              ticketKey="PA-101"
              title="Export trip history as CSV"
              description="Export the selected trip history with dates, distance and fares."
              status="Voting now"
              statusTone="live"
            >
              <p>Round 1</p>
            </TicketPanel>
            <FeltTable
              seats={[
                {
                  id: "sam",
                  name: "Sam",
                  host: true,
                  you: true,
                  state: previewVote ? "voted" : "thinking",
                },
                { id: "mia", name: "Mia", state: "voted" },
                { id: "theo", name: "Theo", state: "thinking" },
                { id: "ari", name: "Ari", state: "voted" },
                { id: "jun", name: "Jun", state: "thinking" },
                { id: "lola", name: "Lola", state: "voted" },
                { id: "rafi", name: "Rafi", state: "thinking" },
                { id: "zane", name: "Zane", state: "voted" },
              ]}
            >
              Pick a card
            </FeltTable>
          </div>
          <Deck unit="hours" value={previewVote} onChange={setPreviewVote} />
        </section>

        <section className={styles.section} aria-labelledby="open-preview">
          <h2 className={styles.sectionHeading} id="open-preview">
            Open estimation preview
          </h2>
          <div className={stageStyles.stage}>
            <TicketPanel title="Open estimation" status="Voting now">
              <p>No ticket needed</p>
            </TicketPanel>
            <FeltTable
              seats={[
                { id: "sam", name: "Sam", host: true, you: true, state: openVote ? "voted" : "thinking" },
                { id: "mia", name: "Mia", state: "voted" },
                { id: "theo", name: "Theo", state: "thinking" },
              ]}
            >
              Pick a card
            </FeltTable>
          </div>
          <Deck unit="hours" value={openVote} onChange={setOpenVote} />
          <OptionalTickets jira={<div>
            <h3>Import from Jira</h3>
            <p>Connect Atlassian to choose a board and import tickets. Access is read-only.</p>
            <Button variant="secondary" disabled>Connect to Atlassian</Button>
          </div>}>
            <Input label="Title" name="preview-ticket-title" />
            <Button variant="secondary">Add ticket</Button>
          </OptionalTickets>
        </section>

        <section className={styles.section} aria-labelledby="guest-preview">
          <h2 className={styles.sectionHeading} id="guest-preview">
            Guest join
          </h2>
          <GuestJoinCard
            tableName="Sprint planning"
            needsName
            name={guestName}
            onNameChange={setGuestName}
            onSubmit={(event) => event.preventDefault()}
          />
        </section>

        <section
          className={styles.section}
          aria-labelledby="guest-create-preview"
        >
          <h2 className={styles.sectionHeading} id="guest-create-preview">
            Guest table creation
          </h2>
          <GuestCreateCard
            needsName
            name={hostName}
            tableName={guestTableName}
            onNameChange={setHostName}
            onTableNameChange={setGuestTableName}
            onSubmit={(event) => event.preventDefault()}
          />
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionHeading}>Colours</h2>
          <div className={styles.swatches}>
            {COLOR_TOKENS.map((token) => (
              <div key={token} className={styles.swatch}>
                <span
                  className={styles.swatchColor}
                  style={{ background: `var(${token})` }}
                />
                <span className={styles.swatchName}>{token}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionHeading}>Radius</h2>
          <div className={styles.row}>
            {RADII.map((r) => (
              <div
                key={r}
                className={styles.radiusBox}
                style={{ borderRadius: `var(${r})` }}
              >
                <span className={styles.swatchName}>{r}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionHeading}>Shadows</h2>
          <div className={styles.row}>
            {SHADOWS.map((s) => (
              <div
                key={s}
                className={styles.shadowBox}
                style={{ boxShadow: `var(${s})` }}
              >
                <span className={styles.swatchName}>{s}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionHeading}>Spacing</h2>
          <div className={styles.spacingRow}>
            {SPACES.map((sp) => (
              <div key={sp} className={styles.spacingItem}>
                <div
                  className={styles.spacingBar}
                  style={{ width: `var(${sp})`, height: `var(${sp})` }}
                />
                <span className={styles.swatchName}>{sp}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionHeading}>Button</h2>
          <div className={styles.componentRow}>
            {(["primary", "secondary", "ghost", "danger"] as const).map(
              (variant) =>
                (["sm", "md", "lg"] as const).map((size) => (
                  <Button
                    key={`${variant}-${size}`}
                    variant={variant}
                    size={size}
                  >
                    {variant} {size}
                  </Button>
                )),
            )}
            <Button variant="primary" disabled>
              Disabled
            </Button>
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionHeading}>Input</h2>
          <div className={styles.componentCol}>
            <Input
              label="Room name"
              hint="Guests see this"
              placeholder="Daily standup"
            />
            <Input label="Your name" error="Name is required" defaultValue="" />
            <Input label="Disabled" disabled defaultValue="Cannot edit" />
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionHeading}>Badge</h2>
          <div className={styles.componentRow}>
            {(
              [
                "neutral",
                "success",
                "warning",
                "danger",
                "live",
                "invite-only",
                "public",
                "high",
                "low",
              ] as const
            ).map((tone) => (
              <Badge key={tone} tone={tone} />
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionHeading}>Avatar</h2>
          <div className={styles.componentRow}>
            {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
              <Avatar
                key={size}
                seed="crystal"
                style="thumbs"
                name={`Crystal (${size})`}
                size={size}
              />
            ))}
            <Avatar seed="sanjay" style="adventurer" name="Sanjay" size="md" />
            <Avatar seed="theo" style="bottts" name="Theo" size="md" />
            <Avatar seed="mika" name="Mika (initial fallback)" size="md" />
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionHeading}>Modal</h2>
          <div className={styles.componentCol}>
            <Button onClick={() => setModalOpen(true)}>Open modal</Button>
            <Modal
              open={modalOpen}
              title="End this room?"
              onClose={() => setModalOpen(false)}
              footer={
                <>
                  <Button variant="ghost" onClick={() => setModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button variant="danger" onClick={() => setModalOpen(false)}>
                    End room
                  </Button>
                </>
              }
            >
              All votes will be cleared and the room will close. This cannot be
              undone.
            </Modal>
            <div style={{ marginTop: "var(--space-4)" }}>
              <Modal open={true} title="Inline preview" inline>
                This renders in flow, without the fixed overlay.
              </Modal>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="chip-stack">
          <h2 className={styles.sectionHeading} id="chip-stack">
            Chip stack
          </h2>
          <div className={styles.componentRow}>
            <ChipStack balance={1} />
            <ChipStack balance={30} />
            <ChipStack balance={137} />
            <ChipStack balance={1250} />
            <ChipStack balance={137} compact />
            <ChipStack balance={1012} delta={12} />
            <ChipStack balance={998} delta={-2} />
            <ChipStack balance={137} owner="sam" />
            <ChipStack balance={137} owner="priya" />
            <ChipStack balance={137} owner="jo" />
            <ChipStack balance={137} owner="lee" compact />
            <ChipStack balance={8} owners={["sam", "priya", "jo", "lee"]} />
            <ChipStack balance={12} owners={["sam", "sam", "sam", "jo", "jo", "jo"]} />
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionHeading}>Toast</h2>
          <div className={styles.componentRow}>
            <Button variant="secondary" onClick={() => toast("Default toast")}>
              Default
            </Button>
            <Button
              variant="secondary"
              onClick={() => toast.success("Invite link copied")}
            >
              Success
            </Button>
            <Button
              variant="secondary"
              onClick={() => toast.warning("Connection unstable")}
            >
              Warning
            </Button>
            <Button
              variant="secondary"
              onClick={() => toast.error("Failed to save")}
            >
              Error
            </Button>
          </div>
        </section>
      </main>
    </div>
  )
}
