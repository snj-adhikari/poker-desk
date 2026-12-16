import { useEffect } from "react"

interface TitleWinner {
  userId: string
  name: string
}

export function winnerTitle(winners: TitleWinner[], currentUserId: string) {
  if (winners.some((w) => w.userId === currentUserId)) {
    return "You won! - Poker Arena"
  }
  return `${winners.map((w) => w.name).join(" & ")} won - Poker Arena`
}

export function useWinnerTitle(title: string | null) {
  useEffect(() => {
    if (!title) return
    const original = document.title
    document.title = title
    return () => {
      document.title = original
    }
  }, [title])
}
