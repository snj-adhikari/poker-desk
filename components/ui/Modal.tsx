"use client"

import { Dialog } from "radix-ui"
import clsx from "clsx"
import styles from "./Modal.module.css"
import utilStyles from "@/styles/utilities.module.css"

interface ModalProps {
  open: boolean
  title: string
  onClose?: () => void
  footer?: React.ReactNode
  inline?: boolean
  className?: string
  children?: React.ReactNode
}

export function Modal({
  open,
  title,
  onClose,
  footer,
  inline,
  className,
  children,
}: ModalProps) {
  if (inline) {
    return (
      <div
        className={clsx(styles.inlineModal, utilStyles.hardShadow, className)}
      >
        <div className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className={clsx(styles.closeBtn, utilStyles.focusRing)}
              aria-label="Close"
            >
              ✕
            </button>
          )}
        </div>
        {children && <div className={styles.body}>{children}</div>}
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    )
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose?.()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={clsx(styles.content, utilStyles.hardShadow, className)}
          onEscapeKeyDown={onClose}
          onPointerDownOutside={onClose}
        >
          <div className={styles.header}>
            <Dialog.Title className={styles.title}>{title}</Dialog.Title>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className={clsx(styles.closeBtn, utilStyles.focusRing)}
                aria-label="Close"
              >
                ✕
              </button>
            )}
          </div>
          {children && (
            <Dialog.Description asChild>
              <div className={styles.body}>{children}</div>
            </Dialog.Description>
          )}
          {footer && <div className={styles.footer}>{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
