import { useId } from "react"
import clsx from "clsx"
import styles from "./Input.module.css"
import utilStyles from "@/styles/utilities.module.css"

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string
  id?: string
  className?: string
}

export function Input({
  label,
  hint,
  error,
  id: idProp,
  className,
  ...rest
}: InputProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  const hintId = `${id}-hint`
  const errorId = `${id}-error`

  return (
    <div className={clsx(styles.wrapper, className)}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={clsx(
          styles.input,
          utilStyles.focusRing,
          error && styles.invalid,
        )}
        {...rest}
      />
      {hint && !error && (
        <span id={hintId} className={styles.hint}>
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className={styles.error} role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
