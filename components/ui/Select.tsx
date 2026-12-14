import { useId } from "react"
import clsx from "clsx"
import styles from "./Select.module.css"
import utilStyles from "@/styles/utilities.module.css"

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  inline?: boolean
  id?: string
}

export function Select({
  label,
  inline,
  id: idProp,
  className,
  children,
  ...rest
}: SelectProps) {
  const autoId = useId()
  const id = idProp ?? autoId

  return (
    <div className={clsx(styles.wrapper, inline && styles.inline, className)}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <select
        id={id}
        className={clsx(styles.select, utilStyles.focusRing)}
        {...rest}
      >
        {children}
      </select>
    </div>
  )
}
