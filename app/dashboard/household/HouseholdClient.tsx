"use client"

import { useCallback, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import Toast, { type ToastMessage } from "@/app/components/Toast"
import { formatEur, formatEurAbs } from "@/lib/format"
import type { HouseholdOverview, Role } from "@/lib/household"
import type { SerializedHouseholdTransaction } from "@/lib/transactions"

type HouseholdRef = {
  id: string
  name: string
  role: Role
  memberCount: number
}

type Invitation = {
  id: string
  email: string
  role: string
  expiresAt: string
  expired: boolean
  invitedByName: string
}

type Category = {
  id: string
  name: string
  type: string
  color: string
  icon: string | null
}

type HouseholdClientProps = {
  currentUserId: string
  households: HouseholdRef[]
  overview?: HouseholdOverview
  invitations?: Invitation[]
  categories?: Category[]
  transactions?: SerializedHouseholdTransaction[]
  hasMore?: boolean
}

const fieldClass =
  "w-full min-h-[44px] bg-secondary border border-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
const labelClass = "block text-sm font-medium text-muted-foreground mb-2"
const errorClass = "mt-2 text-sm text-destructive"
const cardClass = "bg-card border border-border rounded-xl p-6"
const primaryButtonClass =
  "min-h-[44px] bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 rounded-lg font-medium transition-all disabled:opacity-50"
const quietButtonClass =
  "min-h-[44px] bg-secondary border border-border text-foreground px-4 py-2 rounded-lg font-medium transition-all disabled:opacity-50"

export default function HouseholdClient({
  currentUserId,
  households,
  overview,
  invitations = [],
  categories = [],
  transactions = [],
  hasMore = false,
}: HouseholdClientProps) {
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

  const [busy, setBusy] = useState(false)

  /** Every mutation here follows the same shape, so it's written once. */
  const send = useCallback(
    async (
      url: string,
      method: "POST" | "PATCH" | "DELETE",
      body?: unknown
    ): Promise<{ ok: boolean; data: Record<string, unknown> }> => {
      setBusy(true)
      try {
        const res = await fetch(url, {
          method,
          headers: body ? { "Content-Type": "application/json" } : undefined,
          body: body ? JSON.stringify(body) : undefined,
        })
        const data = await res.json().catch(() => ({}))
        return { ok: res.ok, data }
      } catch (error) {
        console.error(`${method} ${url} failed:`, error)
        return { ok: false, data: { error: "Something went wrong." } }
      } finally {
        setBusy(false)
      }
    },
    []
  )

  // ---------- create ----------
  const [newHouseholdName, setNewHouseholdName] = useState("")
  const [createError, setCreateError] = useState<string | null>(null)

  const createHousehold = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newHouseholdName.trim()) {
      setCreateError("Give the household a name.")
      return
    }
    const { ok, data } = await send("/api/households", "POST", {
      name: newHouseholdName,
    })
    if (ok) {
      setNewHouseholdName("")
      setCreateError(null)
      router.refresh()
      showToast("Household created.")
    } else {
      setCreateError((data.error as string) ?? "Couldn't create the household.")
    }
  }

  if (!overview) {
    return (
      <div className="p-6 sm:p-8">
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
            Household
          </h1>
          <p className="text-muted-foreground">
            A shared budget: everyone records what they paid, and Balens works
            out who owes whom.
          </p>
        </div>

        <div className={`${cardClass} max-w-xl`}>
          <h2 className="text-xl font-bold text-foreground mb-4">
            Create a household
          </h2>
          <form onSubmit={createHousehold} className="space-y-4">
            <div>
              <label htmlFor="household-name" className={labelClass}>
                Name
              </label>
              <input
                id="household-name"
                type="text"
                value={newHouseholdName}
                onChange={(e) => {
                  setNewHouseholdName(e.target.value)
                  setCreateError(null)
                }}
                className={fieldClass}
                placeholder="e.g., Chez nous"
                aria-invalid={createError ? true : undefined}
                aria-describedby={createError ? "household-name-error" : undefined}
                required
              />
              {createError && (
                <p id="household-name-error" role="alert" className={errorClass}>
                  {createError}
                </p>
              )}
            </div>
            <button type="submit" disabled={busy} className={primaryButtonClass}>
              {busy ? "Creating…" : "Create household"}
            </button>
          </form>
        </div>

        <Toast toast={toast} onDismiss={dismissToast} />
      </div>
    )
  }

  const isAdmin = overview.role === "admin"
  const base = `/api/households/${overview.id}`

  return (
    <div className="p-6 sm:p-8">
      <HouseholdHeader
        overview={overview}
        households={households}
        isAdmin={isAdmin}
        busy={busy}
        send={send}
        router={router}
        showToast={showToast}
      />

      {/* Shared totals. Only the balance is coloured, like everywhere else. */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className={cardClass}>
          <h2 className={labelClass}>Shared balance</h2>
          <p
            className={`amount text-3xl font-bold ${
              overview.summary.balance >= 0 ? "text-positive" : "text-negative"
            }`}
          >
            {formatEur(overview.summary.balance)}
          </p>
        </div>
        <div className={cardClass}>
          <h2 className={labelClass}>Shared income</h2>
          <p className="amount text-3xl font-bold text-foreground">
            {formatEur(overview.summary.income)}
          </p>
        </div>
        <div className={cardClass}>
          <h2 className={labelClass}>Shared expenses</h2>
          <p className="amount text-3xl font-bold text-foreground">
            {formatEur(overview.summary.expenses)}
          </p>
        </div>
      </div>

      <SettleUp overview={overview} currentUserId={currentUserId} />

      <Members
        overview={overview}
        currentUserId={currentUserId}
        isAdmin={isAdmin}
        base={base}
        busy={busy}
        send={send}
        router={router}
        showToast={showToast}
      />

      <Invitations
        invitations={invitations}
        isAdmin={isAdmin}
        base={base}
        busy={busy}
        send={send}
        router={router}
        showToast={showToast}
      />

      <SharedSpending
        overview={overview}
        categories={categories}
        transactions={transactions}
        hasMore={hasMore}
        currentUserId={currentUserId}
        busy={busy}
        send={send}
        router={router}
        showToast={showToast}
      />

      {isAdmin && (
        <DangerZone
          overview={overview}
          base={base}
          busy={busy}
          send={send}
          router={router}
          showToast={showToast}
        />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}

/* ------------------------------------------------------------------ */

type Sender = (
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: unknown
) => Promise<{ ok: boolean; data: Record<string, unknown> }>

type Router = ReturnType<typeof useRouter>
type Toaster = (
  message: string,
  options?: Omit<ToastMessage, "id" | "message">
) => void

type SectionProps = {
  busy: boolean
  send: Sender
  router: Router
  showToast: Toaster
}

function HouseholdHeader({
  overview,
  households,
  isAdmin,
  busy,
  send,
  router,
  showToast,
}: SectionProps & {
  overview: HouseholdOverview
  households: HouseholdRef[]
  isAdmin: boolean
}) {
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(overview.name)
  const [error, setError] = useState<string | null>(null)

  const rename = async (e: React.FormEvent) => {
    e.preventDefault()
    const { ok, data } = await send(
      `/api/households/${overview.id}`,
      "PATCH",
      { name }
    )
    if (ok) {
      setRenaming(false)
      setError(null)
      router.refresh()
      showToast("Household renamed.")
    } else {
      setError((data.error as string) ?? "Couldn't rename the household.")
    }
  }

  return (
    <div className="mb-8">
      {households.length > 1 && (
        <div className="mb-4">
          <label htmlFor="household-switcher" className={labelClass}>
            Household
          </label>
          <select
            id="household-switcher"
            value={overview.id}
            onChange={(e) =>
              router.push(`/dashboard/household?id=${e.target.value}`)
            }
            className={`${fieldClass} max-w-sm`}
          >
            {households.map((household) => (
              <option key={household.id} value={household.id}>
                {household.name} ({household.memberCount})
              </option>
            ))}
          </select>
        </div>
      )}

      {renaming ? (
        <form onSubmit={rename} className="max-w-md space-y-3">
          <label htmlFor="household-rename" className={labelClass}>
            Household name
          </label>
          <input
            id="household-rename"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError(null)
            }}
            className={fieldClass}
            required
          />
          {error && (
            <p role="alert" className={errorClass}>
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <button type="submit" disabled={busy} className={primaryButtonClass}>
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setRenaming(false)
                setName(overview.name)
                setError(null)
              }}
              className={quietButtonClass}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
            {overview.name}
          </h1>
          <span className="text-sm text-muted-foreground">
            {overview.members.length}{" "}
            {overview.members.length === 1 ? "member" : "members"} · you are{" "}
            {overview.role === "admin" ? "an admin" : "a member"}
          </span>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setRenaming(true)}
              className="min-h-[44px] px-3 text-sm font-medium text-primary hover:underline"
            >
              Rename
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function SettleUp({
  overview,
  currentUserId,
}: {
  overview: HouseholdOverview
  currentUserId: string
}) {
  return (
    <section className={`${cardClass} mb-8`}>
      <h2 className="text-xl font-bold text-foreground mb-1">Settling up</h2>
      <p className="text-sm text-muted-foreground mb-4">
        What each member paid for the household, against the share of shared
        expenses assigned to them.
      </p>

      {overview.settlements.length === 0 ? (
        <p className="text-muted-foreground">
          Everyone is square. Nothing to transfer.
        </p>
      ) : (
        <ul className="space-y-2 mb-6">
          {overview.settlements.map((settlement) => (
            <li
              key={`${settlement.fromUserId}-${settlement.toUserId}`}
              className="flex items-center justify-between gap-4 p-4 bg-secondary rounded-lg border border-border"
            >
              <span className="text-foreground">
                <b>
                  {settlement.fromUserId === currentUserId
                    ? "You"
                    : settlement.fromName}
                </b>{" "}
                {settlement.fromUserId === currentUserId ? "owe" : "owes"}{" "}
                <b>
                  {settlement.toUserId === currentUserId
                    ? "you"
                    : settlement.toName}
                </b>
              </span>
              <span className="amount text-lg font-bold text-foreground">
                {formatEur(settlement.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="pb-2 pr-4 font-medium">Member</th>
              <th className="pb-2 pr-4 font-medium">Paid</th>
              <th className="pb-2 pr-4 font-medium">Their share</th>
              <th className="pb-2 font-medium">Balance</th>
            </tr>
          </thead>
          <tbody>
            {overview.balances.map((balance) => (
              <tr key={balance.userId} className="border-t border-border">
                <td className="py-3 pr-4 text-foreground">
                  {balance.userId === currentUserId
                    ? `${balance.firstName} (you)`
                    : balance.firstName}
                </td>
                <td className="amount py-3 pr-4 text-muted-foreground">
                  {formatEur(balance.paid)}
                </td>
                <td className="amount py-3 pr-4 text-muted-foreground">
                  {formatEur(balance.owed)}
                </td>
                <td
                  className={`amount py-3 font-semibold ${
                    balance.balance >= 0 ? "text-positive" : "text-negative"
                  }`}
                >
                  {balance.balance >= 0 ? "+" : "−"}
                  {formatEurAbs(balance.balance)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Members({
  overview,
  currentUserId,
  isAdmin,
  base,
  busy,
  send,
  router,
  showToast,
}: SectionProps & {
  overview: HouseholdOverview
  currentUserId: string
  isAdmin: boolean
  base: string
}) {
  const changeRole = async (memberId: string, role: Role) => {
    const { ok, data } = await send(`${base}/members/${memberId}`, "PATCH", {
      role,
    })
    if (ok) {
      router.refresh()
      showToast("Role updated.")
    } else {
      showToast((data.error as string) ?? "Couldn't change the role.", {
        tone: "error",
      })
    }
  }

  const remove = async (memberId: string, name: string, isSelf: boolean) => {
    const { ok, data } = await send(`${base}/members/${memberId}`, "DELETE")
    if (ok) {
      if (isSelf) {
        router.push("/dashboard/household")
      }
      router.refresh()
      showToast(isSelf ? "You left the household." : `${name} was removed.`)
    } else {
      showToast((data.error as string) ?? "Couldn't remove that member.", {
        tone: "error",
      })
    }
  }

  return (
    <section className={`${cardClass} mb-8`}>
      <h2 className="text-xl font-bold text-foreground mb-4">Members</h2>
      <ul className="space-y-3">
        {overview.members.map((member) => {
          const isSelf = member.userId === currentUserId
          return (
            <li
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-3 p-4 bg-secondary rounded-lg border border-border"
            >
              <div className="min-w-0">
                <p className="font-medium text-foreground truncate">
                  {member.firstName}
                  {isSelf && (
                    <span className="text-muted-foreground"> (you)</span>
                  )}
                </p>
                <p className="text-sm text-muted-foreground truncate">
                  {member.email}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {isAdmin ? (
                  <>
                    <label
                      htmlFor={`role-${member.id}`}
                      className="sr-only"
                    >{`Role for ${member.firstName}`}</label>
                    <select
                      id={`role-${member.id}`}
                      value={member.role}
                      onChange={(e) =>
                        changeRole(member.id, e.target.value as Role)
                      }
                      disabled={busy}
                      className="min-h-[44px] bg-card border border-border rounded-lg px-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="admin">Admin</option>
                      <option value="member">Member</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        remove(member.id, member.firstName, isSelf)
                      }
                      disabled={busy}
                      className="min-h-[44px] px-3 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10"
                    >
                      {isSelf ? "Leave" : "Remove"}
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-sm text-muted-foreground capitalize">
                      {member.role}
                    </span>
                    {isSelf && (
                      <button
                        type="button"
                        onClick={() => remove(member.id, member.firstName, true)}
                        disabled={busy}
                        className="min-h-[44px] px-3 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10"
                      >
                        Leave
                      </button>
                    )}
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Invitations({
  invitations,
  isAdmin,
  base,
  busy,
  send,
  router,
  showToast,
}: SectionProps & {
  invitations: Invitation[]
  isAdmin: boolean
  base: string
}) {
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<Role>("member")
  const [error, setError] = useState<string | null>(null)

  // Only the hash of a token is stored, so a link can't be looked up again
  // later — which is the point. What we hold here are the links minted in this
  // session; for anything older, the admin issues a fresh one.
  const [links, setLinks] = useState<Record<string, string>>({})

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      showToast("Link copied.")
    } catch {
      showToast("Couldn't copy — select the link and copy it by hand.", {
        tone: "error",
      })
    }
  }

  const issueLink = async (
    address: string,
    forRole: Role,
    { announce }: { announce: boolean }
  ) => {
    const { ok, data } = await send(`${base}/invitations`, "POST", {
      email: address,
      role: forRole,
    })

    if (!ok) {
      const message = (data.error as string) ?? "Couldn't create the invitation."
      if (announce) setError(message)
      else showToast(message, { tone: "error" })
      return null
    }

    const invitation = data.invitation as { id: string }
    const url = data.url as string
    setLinks((current) => ({ ...current, [invitation.id]: url }))
    router.refresh()

    if (data.delivered) {
      showToast(`Invitation sent to ${address}.`)
    } else if (announce) {
      showToast("Invitation ready — send them the link.")
    } else {
      showToast("New link ready. The previous one no longer works.")
    }

    return url
  }

  const invite = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const url = await issueLink(email, role, { announce: true })
    if (url) setEmail("")
  }

  const revoke = async (invitationId: string, address: string) => {
    const { ok, data } = await send(
      `${base}/invitations/${invitationId}`,
      "DELETE"
    )
    if (ok) {
      setLinks((current) => {
        const next = { ...current }
        delete next[invitationId]
        return next
      })
      router.refresh()
      showToast(`Invitation to ${address} revoked.`)
    } else {
      showToast((data.error as string) ?? "Couldn't revoke that invitation.", {
        tone: "error",
      })
    }
  }

  return (
    <section className={`${cardClass} mb-8`}>
      <h2 className="text-xl font-bold text-foreground mb-1">Invitations</h2>
      <p className="text-sm text-muted-foreground mb-4">
        Each invitation is a single-use link, valid for seven days, that only
        works for the address it was issued to. Send it however you like.
      </p>

      {isAdmin && (
        <form onSubmit={invite} className="space-y-4 mb-6">
          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <div>
              <label htmlFor="invite-email" className={labelClass}>
                Email address
              </label>
              <input
                id="invite-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setError(null)
                }}
                className={fieldClass}
                placeholder="them@example.com"
                autoComplete="off"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "invite-email-error" : undefined}
                required
              />
            </div>
            <div>
              <label htmlFor="invite-role" className={labelClass}>
                Role
              </label>
              <select
                id="invite-role"
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                className={fieldClass}
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          {error && (
            <p id="invite-email-error" role="alert" className={errorClass}>
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className={primaryButtonClass}>
            {busy ? "Creating…" : "Create invitation"}
          </button>
        </form>
      )}

      {invitations.length === 0 ? (
        <p className="text-muted-foreground">
          No pending invitations.
          {isAdmin ? "" : " Ask an admin to invite someone."}
        </p>
      ) : (
        <ul className="space-y-3">
          {invitations.map((invitation) => {
            const link = links[invitation.id]
            return (
              <li
                key={invitation.id}
                className="p-4 bg-secondary rounded-lg border border-border"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {invitation.email}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {invitation.expired ? (
                        <span className="text-destructive">Expired</span>
                      ) : (
                        <>
                          Expires{" "}
                          {new Date(invitation.expiresAt).toLocaleDateString(
                            "fr-FR"
                          )}
                        </>
                      )}{" "}
                      · as {invitation.role} · invited by{" "}
                      {invitation.invitedByName}
                    </p>
                  </div>

                  {isAdmin && (
                    <div className="flex flex-wrap items-center gap-1">
                      {!link && (
                        <button
                          type="button"
                          onClick={() =>
                            issueLink(
                              invitation.email,
                              invitation.role as Role,
                              { announce: false }
                            )
                          }
                          disabled={busy}
                          className="min-h-[44px] px-3 rounded-lg text-sm font-medium text-primary hover:underline"
                        >
                          {invitation.expired ? "New link" : "Get link"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => revoke(invitation.id, invitation.email)}
                        disabled={busy}
                        className="min-h-[44px] px-3 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/10"
                      >
                        Revoke
                      </button>
                    </div>
                  )}
                </div>

                {link && (
                  <div className="mt-3 pt-3 border-t border-border">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={`link-${invitation.id}`}
                        className="sr-only"
                      >
                        {`Invitation link for ${invitation.email}`}
                      </label>
                      <input
                        id={`link-${invitation.id}`}
                        type="text"
                        value={link}
                        readOnly
                        onFocus={(e) => e.currentTarget.select()}
                        className="flex-1 min-w-0 min-h-[44px] bg-card border border-border rounded-lg px-3 font-mono text-xs text-foreground"
                      />
                      <button
                        type="button"
                        onClick={() => copy(link)}
                        className={quietButtonClass}
                      >
                        Copy
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Shown once. Reload the page and you&rsquo;ll need a new
                      link — the old one keeps working until then.
                    </p>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function SharedSpending({
  overview,
  categories,
  transactions,
  hasMore,
  currentUserId,
  busy,
  send,
  router,
  showToast,
}: SectionProps & {
  overview: HouseholdOverview
  categories: Category[]
  transactions: SerializedHouseholdTransaction[]
  hasMore: boolean
  currentUserId: string
}) {
  const [showCategoryForm, setShowCategoryForm] = useState(false)
  const [categoryName, setCategoryName] = useState("")
  const [categoryType, setCategoryType] = useState<"expense" | "income">(
    "expense"
  )
  const [categoryColor, setCategoryColor] = useState("#5C20E9")
  const [categoryError, setCategoryError] = useState<string | null>(null)

  const [showForm, setShowForm] = useState(false)
  const [amount, setAmount] = useState("")
  const [type, setType] = useState<"expense" | "income">("expense")
  const [description, setDescription] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [splitWith, setSplitWith] = useState<string[]>(
    overview.members.map((member) => member.userId)
  )
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const filteredCategories = categories.filter(
    (category) => category.type === type
  )

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!categoryName.trim()) {
      setCategoryError("Give the category a name.")
      return
    }
    const { ok, data } = await send("/api/categories", "POST", {
      name: categoryName,
      type: categoryType,
      color: categoryColor,
      householdId: overview.id,
    })
    if (ok) {
      setCategoryName("")
      setCategoryError(null)
      setShowCategoryForm(false)
      router.refresh()
      showToast("Shared category created.")
    } else {
      setCategoryError((data.error as string) ?? "Couldn't create the category.")
    }
  }

  const createTransaction = async (e: React.FormEvent) => {
    e.preventDefault()

    const errors: Record<string, string> = {}
    if (!amount || !(parseFloat(amount) > 0)) {
      errors.amount = "Enter an amount greater than 0."
    }
    if (!categoryId) errors.categoryId = "Pick a category."
    if (!description.trim()) errors.description = "Describe what this was for."
    if (type === "expense" && splitWith.length === 0) {
      errors.split = "Choose at least one person to share this with."
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    const { ok, data } = await send("/api/transactions", "POST", {
      amount: parseFloat(amount),
      type,
      description,
      categoryId,
      date: new Date(date).toISOString(),
      householdId: overview.id,
      splitWith: type === "expense" ? splitWith : undefined,
    })

    if (ok) {
      setAmount("")
      setDescription("")
      setCategoryId("")
      setDate(new Date().toISOString().split("T")[0])
      setShowForm(false)
      router.refresh()
      showToast("Shared transaction added.")
    } else {
      setFieldErrors({
        categoryId: (data.error as string) ?? "Couldn't save this transaction.",
      })
    }
  }

  const removeTransaction = async (id: string, label: string) => {
    const { ok, data } = await send(`/api/transactions/${id}`, "DELETE")
    if (ok) {
      router.refresh()
      showToast(`Deleted “${label}”.`)
    } else {
      showToast((data.error as string) ?? "Couldn't delete that transaction.", {
        tone: "error",
      })
    }
  }

  const toggleSplit = (userId: string) => {
    setSplitWith((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId]
    )
    setFieldErrors((current) => ({ ...current, split: "" }))
  }

  return (
    <section className={`${cardClass} mb-8`}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-xl font-bold text-foreground">Shared spending</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setShowForm((open) => !open)}
            className={primaryButtonClass}
          >
            {showForm ? "Cancel" : "Add shared transaction"}
          </button>
          <button
            type="button"
            onClick={() => setShowCategoryForm((open) => !open)}
            className={quietButtonClass}
          >
            {showCategoryForm ? "Cancel" : "Add shared category"}
          </button>
        </div>
      </div>

      {showCategoryForm && (
        <form
          onSubmit={createCategory}
          className="space-y-4 mb-6 p-4 rounded-lg bg-secondary border border-border"
        >
          <div>
            <label htmlFor="shared-category-name" className={labelClass}>
              Category name
            </label>
            <input
              id="shared-category-name"
              type="text"
              value={categoryName}
              onChange={(e) => {
                setCategoryName(e.target.value)
                setCategoryError(null)
              }}
              className={fieldClass}
              placeholder="e.g., Rent, Groceries"
              required
            />
            {categoryError && (
              <p role="alert" className={errorClass}>
                {categoryError}
              </p>
            )}
          </div>

          <fieldset>
            <legend className={labelClass}>Type</legend>
            <div className="flex gap-2">
              {(["expense", "income"] as const).map((option) => (
                <label
                  key={option}
                  className={`flex-1 min-h-[44px] flex items-center justify-center rounded-lg border cursor-pointer capitalize transition-colors ${
                    categoryType === option
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  <input
                    type="radio"
                    name="shared-category-type"
                    value={option}
                    checked={categoryType === option}
                    onChange={() => setCategoryType(option)}
                    className="sr-only"
                  />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="shared-category-color" className={labelClass}>
              Color
            </label>
            <input
              id="shared-category-color"
              type="color"
              value={categoryColor}
              onChange={(e) => setCategoryColor(e.target.value)}
              className="w-20 h-11 rounded border border-border cursor-pointer bg-card"
            />
          </div>

          <button type="submit" disabled={busy} className={primaryButtonClass}>
            Create shared category
          </button>
        </form>
      )}

      {showForm && (
        <form
          onSubmit={createTransaction}
          className="space-y-4 mb-6 p-4 rounded-lg bg-secondary border border-border"
        >
          <fieldset>
            <legend className={labelClass}>Type</legend>
            <div className="flex gap-2">
              {(["expense", "income"] as const).map((option) => (
                <label
                  key={option}
                  className={`flex-1 min-h-[44px] flex items-center justify-center rounded-lg border cursor-pointer capitalize transition-colors ${
                    type === option
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  <input
                    type="radio"
                    name="shared-transaction-type"
                    value={option}
                    checked={type === option}
                    onChange={() => {
                      setType(option)
                      setCategoryId("")
                    }}
                    className="sr-only"
                  />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="shared-amount" className={labelClass}>
              Amount (€)
            </label>
            <input
              id="shared-amount"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value)
                setFieldErrors((current) => ({ ...current, amount: "" }))
              }}
              className={`${fieldClass} amount`}
              placeholder="0,00"
              required
            />
            {fieldErrors.amount && (
              <p role="alert" className={errorClass}>
                {fieldErrors.amount}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="shared-category" className={labelClass}>
              Category
            </label>
            <select
              id="shared-category"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value)
                setFieldErrors((current) => ({ ...current, categoryId: "" }))
              }}
              className={fieldClass}
              required
            >
              <option value="">Select a category</option>
              {filteredCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {fieldErrors.categoryId && (
              <p role="alert" className={errorClass}>
                {fieldErrors.categoryId}
              </p>
            )}
            {filteredCategories.length === 0 && (
              <p className="text-sm text-muted-foreground mt-2">
                No shared {type} categories yet. Create one first.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="shared-description" className={labelClass}>
              Description
            </label>
            <input
              id="shared-description"
              type="text"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value)
                setFieldErrors((current) => ({ ...current, description: "" }))
              }}
              className={fieldClass}
              placeholder="e.g., Weekly groceries"
              required
            />
            {fieldErrors.description && (
              <p role="alert" className={errorClass}>
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="shared-date" className={labelClass}>
              Date
            </label>
            <input
              id="shared-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={fieldClass}
              required
            />
          </div>

          {type === "expense" && (
            <fieldset>
              <legend className={labelClass}>
                Split between — you paid, these people owe their share
              </legend>
              <div className="space-y-2">
                {overview.members.map((member) => (
                  <label
                    key={member.userId}
                    className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg border border-border bg-card cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={splitWith.includes(member.userId)}
                      onChange={() => toggleSplit(member.userId)}
                      className="w-5 h-5 accent-[hsl(var(--primary))]"
                    />
                    <span className="text-foreground">
                      {member.firstName}
                      {member.userId === currentUserId && (
                        <span className="text-muted-foreground"> (you)</span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
              {fieldErrors.split && (
                <p role="alert" className={errorClass}>
                  {fieldErrors.split}
                </p>
              )}
            </fieldset>
          )}

          <button type="submit" disabled={busy} className={primaryButtonClass}>
            {busy ? "Saving…" : "Add shared transaction"}
          </button>
        </form>
      )}

      {transactions.length === 0 ? (
        <p className="text-muted-foreground">
          Nothing shared yet. Add the first household expense to see who owes
          what.
        </p>
      ) : (
        <>
          <ul className="space-y-3">
            {transactions.map((transaction) => (
              <li
                key={transaction.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4 bg-secondary rounded-lg border border-border"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className="w-10 h-10 shrink-0 rounded-lg flex items-center justify-center"
                    style={{
                      backgroundColor: transaction.category.color + "20",
                    }}
                  >
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: transaction.category.color }}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {transaction.description}
                    </p>
                    <p className="text-sm text-muted-foreground truncate">
                      {transaction.category.name} ·{" "}
                      {new Date(transaction.date).toLocaleDateString("fr-FR")} ·
                      paid by{" "}
                      {transaction.paidBy.id === currentUserId
                        ? "you"
                        : transaction.paidBy.firstName}
                      {transaction.shares.length > 0 && (
                        <> · split {transaction.shares.length} ways</>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <p className="amount text-lg font-bold text-foreground">
                    {transaction.type === "income" ? "+" : "−"}
                    {formatEurAbs(transaction.amount)}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      removeTransaction(transaction.id, transaction.description)
                    }
                    disabled={busy}
                    className="text-muted-foreground hover:text-negative transition-colors p-3 rounded-lg"
                    aria-label={`Delete shared transaction: ${transaction.description}`}
                    title="Delete transaction"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {hasMore && (
            <p className="mt-4 text-sm text-muted-foreground">
              Showing the 50 most recent shared transactions.
            </p>
          )}
        </>
      )}
    </section>
  )
}

function DangerZone({
  overview,
  base,
  busy,
  send,
  router,
  showToast,
}: SectionProps & { overview: HouseholdOverview; base: string }) {
  const [open, setOpen] = useState(false)
  const [confirmation, setConfirmation] = useState("")
  const [error, setError] = useState<string | null>(null)

  const destroy = async (e: React.FormEvent) => {
    e.preventDefault()
    if (confirmation !== overview.name) {
      setError("Type the household name exactly to confirm.")
      return
    }
    const { ok, data } = await send(base, "DELETE")
    if (ok) {
      router.push("/dashboard/household")
      router.refresh()
      showToast("Household deleted.")
    } else {
      setError((data.error as string) ?? "Couldn't delete the household.")
    }
  }

  return (
    <section className="bg-card border border-destructive/40 rounded-xl p-6">
      <h2 className="text-xl font-bold text-foreground mb-2">
        Delete this household
      </h2>
      <p className="text-muted-foreground mb-4">
        Everyone loses access, and the shared categories and shared transactions
        go with it. Personal budgets are untouched.
      </p>

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-[44px] px-6 py-3 rounded-lg font-medium border border-destructive/50 text-destructive hover:bg-destructive/10 transition-all"
        >
          Delete household
        </button>
      ) : (
        <form onSubmit={destroy} className="space-y-4 max-w-md">
          <div>
            <label htmlFor="household-confirm" className={labelClass}>
              Type <b className="text-foreground">{overview.name}</b> to confirm
            </label>
            <input
              id="household-confirm"
              type="text"
              value={confirmation}
              onChange={(e) => {
                setConfirmation(e.target.value)
                setError(null)
              }}
              className={fieldClass}
              autoComplete="off"
              required
            />
            {error && (
              <p role="alert" className={errorClass}>
                {error}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-6 py-3 rounded-lg font-medium bg-destructive text-destructive-foreground hover:opacity-90 disabled:opacity-50"
            >
              Delete permanently
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                setConfirmation("")
                setError(null)
              }}
              className={quietButtonClass}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
