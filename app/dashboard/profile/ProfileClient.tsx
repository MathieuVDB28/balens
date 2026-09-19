"use client"

import { useCallback, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { signOut } from "next-auth/react"
import Toast, { type ToastMessage } from "@/app/components/Toast"

type ProfileClientProps = {
  email: string
  firstName: string
  memberSince: string
  counts: { categories: number; transactions: number }
}

/** { error, field } is what every profile endpoint answers with on a refusal. */
type ApiError = { error?: string; field?: string }

export default function ProfileClient({
  email,
  firstName,
  memberSince,
  counts,
}: ProfileClientProps) {
  const router = useRouter()

  const [toast, setToast] = useState<ToastMessage | null>(null)
  const nextToastId = useRef(0)
  const dismissToast = useCallback(() => setToast(null), [])
  const showToast = useCallback(
    (message: string, options: Omit<ToastMessage, "id" | "message"> = {}) => {
      nextToastId.current += 1
      setToast({ id: nextToastId.current, message, ...options })
    },
    []
  )

  // --- identity ---
  const [name, setName] = useState(firstName)
  const [address, setAddress] = useState(email)
  const [identityErrors, setIdentityErrors] = useState<Record<string, string>>({})
  const [savingIdentity, setSavingIdentity] = useState(false)

  // --- password ---
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({})
  const [savingPassword, setSavingPassword] = useState(false)

  // --- deletion ---
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState("")
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fieldClass =
    "w-full min-h-[44px] bg-secondary border border-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
  const labelClass = "block text-sm font-medium text-muted-foreground mb-2"
  const errorClass = "mt-2 text-sm text-destructive"
  const cardClass = "bg-card border border-border rounded-xl p-6"
  const primaryButtonClass =
    "bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 rounded-lg font-medium transition-all disabled:opacity-50"

  const saveIdentity = async (e: React.FormEvent) => {
    e.preventDefault()
    setIdentityErrors({})
    setSavingIdentity(true)

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName: name, email: address }),
      })
      const data: ApiError = await res.json()

      if (res.ok) {
        // The pages that display the name read it from the database, so a
        // refresh is enough — no token to re-mint.
        router.refresh()
        showToast("Profile saved.")
      } else {
        setIdentityErrors({
          [data.field ?? "form"]: data.error ?? "Couldn't save your profile.",
        })
      }
    } catch (error) {
      console.error("Error saving profile:", error)
      showToast("Couldn't save your profile.", { tone: "error" })
    } finally {
      setSavingIdentity(false)
    }
  }

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordErrors({})

    if (newPassword !== confirmPassword) {
      setPasswordErrors({ confirmPassword: "These two don't match." })
      return
    }

    setSavingPassword(true)

    try {
      const res = await fetch("/api/profile/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const data: ApiError = await res.json()

      if (res.ok) {
        setCurrentPassword("")
        setNewPassword("")
        setConfirmPassword("")
        showToast("Password changed.")
      } else {
        setPasswordErrors({
          [data.field ?? "form"]: data.error ?? "Couldn't change your password.",
        })
      }
    } catch (error) {
      console.error("Error changing password:", error)
      showToast("Couldn't change your password.", { tone: "error" })
    } finally {
      setSavingPassword(false)
    }
  }

  const deleteAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    setDeleteError(null)
    setDeleting(true)

    try {
      const res = await fetch("/api/profile", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      })

      if (res.ok) {
        // Nothing to come back to, so this one leaves rather than toasting.
        await signOut({ callbackUrl: "/" })
      } else {
        const data: ApiError = await res.json()
        setDeleteError(data.error ?? "Couldn't delete your account.")
        setDeleting(false)
      }
    } catch (error) {
      console.error("Error deleting account:", error)
      setDeleteError("Couldn't delete your account.")
      setDeleting(false)
    }
  }

  return (
    <div className="p-6 sm:p-8">
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
          Profile
        </h1>
        <p className="text-muted-foreground">
          Member since{" "}
          {new Date(memberSince).toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      </div>

      <div className="max-w-2xl space-y-6">
        {/* Identity */}
        <section className={cardClass}>
          <h2 className="text-xl font-bold text-foreground mb-4">Your details</h2>
          <form onSubmit={saveIdentity} className="space-y-4">
            <div>
              <label htmlFor="profile-first-name" className={labelClass}>
                First name
              </label>
              <input
                id="profile-first-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setIdentityErrors({})
                }}
                className={fieldClass}
                autoComplete="given-name"
                aria-invalid={identityErrors.firstName ? true : undefined}
                aria-describedby={
                  identityErrors.firstName ? "profile-first-name-error" : undefined
                }
                required
              />
              {identityErrors.firstName && (
                <p id="profile-first-name-error" role="alert" className={errorClass}>
                  {identityErrors.firstName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="profile-email" className={labelClass}>
                Email
              </label>
              <input
                id="profile-email"
                type="email"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value)
                  setIdentityErrors({})
                }}
                className={fieldClass}
                autoComplete="email"
                aria-invalid={identityErrors.email ? true : undefined}
                aria-describedby={
                  identityErrors.email ? "profile-email-error" : undefined
                }
                required
              />
              {identityErrors.email && (
                <p id="profile-email-error" role="alert" className={errorClass}>
                  {identityErrors.email}
                </p>
              )}
              <p className="mt-2 text-sm text-muted-foreground">
                This is the address you log in with.
              </p>
            </div>

            {identityErrors.form && (
              <p role="alert" className={errorClass}>
                {identityErrors.form}
              </p>
            )}

            <button
              type="submit"
              disabled={savingIdentity}
              className={primaryButtonClass}
            >
              {savingIdentity ? "Saving…" : "Save changes"}
            </button>
          </form>
        </section>

        {/* Password */}
        <section className={cardClass}>
          <h2 className="text-xl font-bold text-foreground mb-4">Password</h2>
          <form onSubmit={changePassword} className="space-y-4">
            <div>
              <label htmlFor="profile-current-password" className={labelClass}>
                Current password
              </label>
              <input
                id="profile-current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value)
                  setPasswordErrors({})
                }}
                className={fieldClass}
                autoComplete="current-password"
                aria-invalid={passwordErrors.currentPassword ? true : undefined}
                aria-describedby={
                  passwordErrors.currentPassword
                    ? "profile-current-password-error"
                    : undefined
                }
                required
              />
              {passwordErrors.currentPassword && (
                <p
                  id="profile-current-password-error"
                  role="alert"
                  className={errorClass}
                >
                  {passwordErrors.currentPassword}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="profile-new-password" className={labelClass}>
                New password
              </label>
              <input
                id="profile-new-password"
                type="password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value)
                  setPasswordErrors({})
                }}
                className={fieldClass}
                autoComplete="new-password"
                minLength={8}
                aria-invalid={passwordErrors.newPassword ? true : undefined}
                aria-describedby={
                  passwordErrors.newPassword
                    ? "profile-new-password-error"
                    : "profile-new-password-hint"
                }
                required
              />
              {passwordErrors.newPassword ? (
                <p
                  id="profile-new-password-error"
                  role="alert"
                  className={errorClass}
                >
                  {passwordErrors.newPassword}
                </p>
              ) : (
                <p
                  id="profile-new-password-hint"
                  className="mt-2 text-sm text-muted-foreground"
                >
                  At least 8 characters.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="profile-confirm-password" className={labelClass}>
                Confirm new password
              </label>
              <input
                id="profile-confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  setPasswordErrors({})
                }}
                className={fieldClass}
                autoComplete="new-password"
                minLength={8}
                aria-invalid={passwordErrors.confirmPassword ? true : undefined}
                aria-describedby={
                  passwordErrors.confirmPassword
                    ? "profile-confirm-password-error"
                    : undefined
                }
                required
              />
              {passwordErrors.confirmPassword && (
                <p
                  id="profile-confirm-password-error"
                  role="alert"
                  className={errorClass}
                >
                  {passwordErrors.confirmPassword}
                </p>
              )}
            </div>

            {passwordErrors.form && (
              <p role="alert" className={errorClass}>
                {passwordErrors.form}
              </p>
            )}

            <button
              type="submit"
              disabled={savingPassword}
              className={primaryButtonClass}
            >
              {savingPassword ? "Changing…" : "Change password"}
            </button>
          </form>
        </section>

        {/* Deletion */}
        <section className="bg-card border border-destructive/40 rounded-xl p-6">
          <h2 className="text-xl font-bold text-foreground mb-2">
            Delete your account
          </h2>
          {/*
            Says what goes, with the real counts, before asking. A confirm()
            dialog would have said "are you sure?" and nothing else.
          */}
          <p className="text-muted-foreground mb-4">
            This erases your account, your {counts.categories}{" "}
            {counts.categories === 1 ? "category" : "categories"} and your{" "}
            {counts.transactions}{" "}
            {counts.transactions === 1 ? "transaction" : "transactions"}. It
            can&rsquo;t be undone.
          </p>

          {!deleteOpen ? (
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="min-h-[44px] px-6 py-3 rounded-lg font-medium border border-destructive/50 text-destructive hover:bg-destructive/10 transition-all"
            >
              Delete my account
            </button>
          ) : (
            <form onSubmit={deleteAccount} className="space-y-4">
              <div>
                <label htmlFor="profile-delete-password" className={labelClass}>
                  Type your password to confirm
                </label>
                <input
                  id="profile-delete-password"
                  type="password"
                  value={deletePassword}
                  onChange={(e) => {
                    setDeletePassword(e.target.value)
                    setDeleteError(null)
                  }}
                  className={fieldClass}
                  autoComplete="current-password"
                  aria-invalid={deleteError ? true : undefined}
                  aria-describedby={
                    deleteError ? "profile-delete-password-error" : undefined
                  }
                  required
                />
                {deleteError && (
                  <p
                    id="profile-delete-password-error"
                    role="alert"
                    className={errorClass}
                  >
                    {deleteError}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={deleting}
                  className="min-h-[44px] px-6 py-3 rounded-lg font-medium bg-destructive text-destructive-foreground hover:opacity-90 transition-all disabled:opacity-50"
                >
                  {deleting ? "Deleting…" : "Delete permanently"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteOpen(false)
                    setDeletePassword("")
                    setDeleteError(null)
                  }}
                  className="min-h-[44px] px-6 py-3 rounded-lg font-medium bg-secondary border border-border text-foreground transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}
