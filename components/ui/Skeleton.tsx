import clsx from "clsx"
import styles from "./Skeleton.module.css"

interface SkeletonProps {
  height?: string
  width?: string
  className?: string
}

export function Skeleton({ height, width, className }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={clsx(styles.skeleton, className)}
      style={{ blockSize: height, inlineSize: width }}
    />
  )
}
