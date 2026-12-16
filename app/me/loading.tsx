import { Skeleton } from "@/components/ui/Skeleton"
import styles from "./me.module.css"

export default function MeLoading() {
  return (
    <div
      className={styles.skeletons}
      role="status"
      aria-label="Loading profile"
    >
      <Skeleton height="5rem" />
      <Skeleton height="12rem" />
      <Skeleton height="8rem" />
    </div>
  )
}
