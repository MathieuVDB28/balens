"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export default function AcceptInvitation({
  token,
  householdName,
}: {
  token: string
  householdName: string
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const accept = async () => {
    setBusy(true)
    setError(null)

    try {
      const res = await fetch(`/api/invitations/${token}`, { method: "POST" })
      const data = await res.json().catch(() => ({}))

      if (res.ok) {
        router.push(`/dashboard/household?id=${data.householdId}`)
        router.refresh()
      } else {
        setError(data.error ?? "Couldn't accept this invitation.")
        setBusy(false)
      }
    } catch (caught) {
      console.error("Error accepting invitation:", caught)
      setError("Couldn't accept this invitation.")
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={accept}
        disabled={busy}
        className="w-full min-h-[44px] bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 rounded-lg font-medium transition-all disabled:opacity-50"
      >
        {busy ? "Joining…" : `Join ${householdName}`}
      </button>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
