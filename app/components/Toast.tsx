"use client"

import { useEffect } from "react"

export type ToastMessage = {
  /** Bumped on every new toast so the dismiss timer restarts. */
  id: number
  message: string
  tone?: "default" | "error"
  action?: {
    label: string
    onClick: () => void
  }
}

type ToastProps = {
  toast: ToastMessage | null
  onDismiss: () => void
  /** Long enough to read the sentence and reach for Undo. */
  durationMs?: number
}

/**
 * Replaces alert()/confirm(). A dialog blocks the thread and makes the user
 * answer a question before anything happens; this reports what already
 * happened and offers a way back — which is what an undoable delete needs.
 */
export default function Toast({
  toast,
  onDismiss,
  durationMs = 5000,
}: ToastProps) {
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(onDismiss, durationMs)
    return () => clearTimeout(timer)
  }, [toast, durationMs, onDismiss])

  if (!toast) return null

  const isError = toast.tone === "error"

  return (
    <div
      // An error is worth interrupting for; a confirmation is not.
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      // Clears the mobile tab bar, which is fixed to the bottom below lg.
      className="fixed inset-x-4 bottom-28 z-50 lg:inset-x-auto lg:right-6 lg:bottom-6 lg:max-w-md"
    >
      <div
        className={`flex items-center justify-between gap-4 rounded-lg border px-4 py-3 shadow-lg ${
          isError
            ? "border-destructive/50 bg-card text-destructive"
            : "border-border bg-card text-foreground"
        }`}
      >
        <p className="text-sm">{toast.message}</p>
        <div className="flex shrink-0 items-center gap-1">
          {toast.action && (
            <button
              type="button"
              onClick={toast.action.onClick}
              className="min-h-[44px] rounded-md px-3 text-sm font-semibold text-primary hover:underline"
            >
              {toast.action.label}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
