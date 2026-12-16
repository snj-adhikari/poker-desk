"use client"

import { useEffect, useState } from "react"
import styles from "./WinnerWindow.module.css"
import { useWinnerTitle, winnerTitle } from "./useWinnerTitle"

interface Winner {
  userId: string
  name: string
  chips: number
}

interface WinnerWindowProps {
  winners: Winner[]
  currentUserId: string
}

export function WinnerWindow({ winners, currentUserId }: WinnerWindowProps) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 5000)
    return () => clearTimeout(timer)
  }, [])

  const active = visible && winners.length > 0
  useWinnerTitle(active ? winnerTitle(winners, currentUserId) : null)

  if (!active) return null

  const me = winners.find((w) => w.userId === currentUserId)

  return (
    <div
      className={styles.backdrop}
      onClick={() => setVisible(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Winner"
    >
      <div className={styles.card}>
        {me ? (
          <>
            <p className={styles.headline}>You won {me.chips} chips!</p>
            {winners.length > 1 && (
              <p className={styles.also}>
                Also:{" "}
                {winners
                  .filter((w) => w.userId !== currentUserId)
                  .map((w) => w.name)
                  .join(", ")}
              </p>
            )}
          </>
        ) : (
          <>
            <p className={styles.headline}>
              {winners.map((w) => w.name).join(" & ")} won!
            </p>
            <p className={styles.chips}>{winners[0].chips} chips</p>
          </>
        )}
        <button className={styles.dismiss} onClick={() => setVisible(false)}>
          Dismiss
        </button>
      </div>
    </div>
  )
}
