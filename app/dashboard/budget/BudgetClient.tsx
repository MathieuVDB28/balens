"use client"

import { useCallback, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import Toast, { type ToastMessage } from "@/app/components/Toast"
import { formatEur, formatEurAbs } from "@/lib/format"
import type { BudgetSummary } from "@/lib/budget"
import type { SerializedTransaction } from "@/lib/transactions"

type Category = {
  id: string
  name: string
  type: string
  color: string
  icon?: string | null
}

type FieldErrors = {
  amount?: string
  categoryId?: string
  description?: string
}

/**
 * The list is ordered by date then id, like the query that produced it. A
 * restored transaction keeps its original date, so it has to go back where it
 * was rather than on top.
 */
function insertSorted(
  list: SerializedTransaction[],
  transaction: SerializedTransaction
): SerializedTransaction[] {
  const merged = [...list, transaction]
  return merged.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1
    return a.id < b.id ? 1 : -1
  })
}

type BudgetClientProps = {
  /** Computed in Postgres, not here — see lib/budget.ts */
  summary: BudgetSummary
  initialTransactions: SerializedTransaction[]
  initialCursor: string | null
  initialCategories: Category[]
}

export default function BudgetClient({
  summary,
  initialTransactions,
  initialCursor,
  initialCategories,
}: BudgetClientProps) {
  const router = useRouter()

  // The server owns `summary`; the client owns the list it appends to and
  // deletes from. router.refresh() re-runs the page so the totals catch up.
  const [transactions, setTransactions] = useState(initialTransactions)
  const [cursor, setCursor] = useState(initialCursor)
  const [categories, setCategories] = useState(initialCategories)
  const [loadingMore, setLoadingMore] = useState(false)

  const [showForm, setShowForm] = useState(false)
  const [showCategoryForm, setShowCategoryForm] = useState(false)

  // Feedback lives in the page now: validation under the field that caused it,
  // and a toast for what already happened. No alert(), no confirm().
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const nextToastId = useRef(0)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [categoryError, setCategoryError] = useState<string | null>(null)

  const dismissToast = useCallback(() => setToast(null), [])

  const showToast = useCallback(
    (message: string, options: Omit<ToastMessage, "id" | "message"> = {}) => {
      nextToastId.current += 1
      setToast({ id: nextToastId.current, message, ...options })
    },
    []
  )

  // Form state
  const [amount, setAmount] = useState("")
  const [type, setType] = useState<"income" | "expense">("expense")
  const [description, setDescription] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])

  // Category form state
  const [newCategoryName, setNewCategoryName] = useState("")
  const [newCategoryType, setNewCategoryType] = useState<"income" | "expense">("expense")
  const [newCategoryColor, setNewCategoryColor] = useState("#5C20E9")

  const loadMore = async () => {
    if (!cursor || loadingMore) return
    setLoadingMore(true)
    try {
      const res = await fetch(`/api/transactions?cursor=${cursor}`)
      if (res.ok) {
        const data = await res.json()
        setTransactions((current) => [...current, ...data.transactions])
        setCursor(data.nextCursor)
      } else {
        showToast("Couldn't load more transactions.", { tone: "error" })
      }
    } catch (error) {
      console.error("Error loading more transactions:", error)
      showToast("Couldn't load more transactions.", { tone: "error" })
    } finally {
      setLoadingMore(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Say which field is wrong, next to that field. "Please fill in all
    // fields" in a modal said neither.
    const errors: FieldErrors = {}
    if (!amount || !(parseFloat(amount) > 0)) {
      errors.amount = "Enter an amount greater than 0."
    }
    if (!categoryId) {
      errors.categoryId = "Pick a category."
    }
    if (!description.trim()) {
      errors.description = "Describe what this was for."
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: parseFloat(amount),
          type,
          description,
          categoryId,
          date: new Date(date).toISOString(),
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setTransactions((current) => insertSorted(current, data.transaction))

        // Reset form
        setAmount("")
        setDescription("")
        setCategoryId("")
        setDate(new Date().toISOString().split("T")[0])
        setShowForm(false)

        router.refresh()
      } else {
        const error = await res.json()
        // The server's complaints are about the category/type pair, so they
        // belong under the category select.
        setFieldErrors({
          categoryId: error.error || "Couldn't save this transaction.",
        })
      }
    } catch (error) {
      console.error("Error creating transaction:", error)
      showToast("Couldn't save this transaction.", { tone: "error" })
    }
  }

  /**
   * Re-creates a transaction the user just deleted. It comes back with a new
   * id — the row is gone from the database, this writes an identical one — but
   * with the same amount, date, description and category, which is what the
   * user means by "undo".
   */
  const restoreTransaction = async (deleted: SerializedTransaction) => {
    dismissToast()

    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: deleted.amount,
          type: deleted.type,
          description: deleted.description,
          categoryId: deleted.category.id,
          date: deleted.date,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setTransactions((current) => insertSorted(current, data.transaction))
        router.refresh()
      } else {
        showToast("Couldn't restore that transaction.", { tone: "error" })
      }
    } catch (error) {
      console.error("Error restoring transaction:", error)
      showToast("Couldn't restore that transaction.", { tone: "error" })
    }
  }

  const handleDeleteTransaction = async (transaction: SerializedTransaction) => {
    // No confirm(): the delete happens, and the toast offers the way back.
    // An action you can undo doesn't need a question first.
    setTransactions((current) =>
      current.filter((t) => t.id !== transaction.id)
    )

    try {
      const res = await fetch(`/api/transactions/${transaction.id}`, {
        method: "DELETE",
      })

      if (res.ok) {
        router.refresh()
        showToast(`Deleted “${transaction.description}”.`, {
          action: {
            label: "Undo",
            onClick: () => restoreTransaction(transaction),
          },
        })
      } else {
        // Put it back: the row is still there, only the request failed.
        setTransactions((current) => insertSorted(current, transaction))
        showToast("Couldn't delete that transaction.", { tone: "error" })
      }
    } catch (error) {
      console.error("Error deleting transaction:", error)
      setTransactions((current) => insertSorted(current, transaction))
      showToast("Couldn't delete that transaction.", { tone: "error" })
    }
  }

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newCategoryName.trim()) {
      setCategoryError("Give the category a name.")
      return
    }

    setCategoryError(null)

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCategoryName,
          type: newCategoryType,
          color: newCategoryColor,
        }),
      })

      if (res.ok) {
        const data = await res.json()
        setCategories([...categories, data.category])
        setNewCategoryName("")
        setNewCategoryColor("#5C20E9")
        setShowCategoryForm(false)
        showToast(`Category “${data.category.name}” created.`)
      } else {
        const error = await res.json()
        // Including the 409 for a duplicate name, which reads as a note under
        // the name field rather than as a system error.
        setCategoryError(error.error || "Couldn't create this category.")
      }
    } catch (error) {
      console.error("Error creating category:", error)
      setCategoryError("Couldn't create this category.")
    }
  }

  const filteredCategories = categories.filter((c) => c.type === type)

  // min-h-[44px]: px-4 py-2 alone rendered these at ~42px, under the
  // recommended touch target.
  const fieldClass =
    "w-full min-h-[44px] bg-secondary border border-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
  const labelClass = "block text-sm font-medium text-muted-foreground mb-2"
  const errorClass = "mt-2 text-sm text-destructive"

  return (
    <div className="p-6 sm:p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
          Personal Budget
        </h1>
        <p className="text-muted-foreground">Track your income and expenses</p>
      </div>

      {/*
        Summary cards. The label already says "Income" and "Expenses", so the
        figure doesn't repeat it in colour — the balance is the one number worth
        colouring, and it's the one the eye should land on first.
      */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className={labelClass}>Total balance</h2>
          <p
            className={`amount text-3xl font-bold ${
              summary.balance >= 0 ? "text-positive" : "text-negative"
            }`}
          >
            {formatEur(summary.balance)}
          </p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className={labelClass}>Total income</h2>
          <p className="amount text-3xl font-bold text-foreground">
            {formatEur(summary.income)}
          </p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className={labelClass}>Total expenses</h2>
          <p className="amount text-3xl font-bold text-foreground">
            {formatEur(summary.expenses)}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-4 mb-8">
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 rounded-lg font-medium transition-all"
        >
          {showForm ? "Cancel" : "Add transaction"}
        </button>
        <button
          onClick={() => setShowCategoryForm(!showCategoryForm)}
          className="bg-card border border-border hover:border-primary/50 text-foreground px-6 py-3 rounded-lg font-medium transition-all"
        >
          {showCategoryForm ? "Cancel" : "Add category"}
        </button>
      </div>

      {/* Category Form */}
      {showCategoryForm && (
        <div className="bg-card border border-border rounded-xl p-6 mb-8">
          <h2 className="text-xl font-bold text-foreground mb-4">
            Create new category
          </h2>
          <form onSubmit={handleCreateCategory} className="space-y-4">
            <div>
              <label htmlFor="category-name" className={labelClass}>
                Category name
              </label>
              <input
                id="category-name"
                type="text"
                value={newCategoryName}
                onChange={(e) => {
                  setNewCategoryName(e.target.value)
                  setCategoryError(null)
                }}
                className={fieldClass}
                placeholder="e.g., Groceries, Salary"
                aria-invalid={categoryError ? true : undefined}
                aria-describedby={categoryError ? "category-name-error" : undefined}
                required
              />
              {categoryError && (
                <p id="category-name-error" role="alert" className={errorClass}>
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
                    className={`flex-1 min-h-[44px] flex items-center justify-center gap-2 px-4 rounded-lg border cursor-pointer capitalize transition-colors ${
                      newCategoryType === option
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border bg-secondary text-muted-foreground"
                    }`}
                  >
                    <input
                      type="radio"
                      name="category-type"
                      value={option}
                      checked={newCategoryType === option}
                      onChange={() => setNewCategoryType(option)}
                      className="sr-only"
                    />
                    {option}
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="category-color" className={labelClass}>
                Color
              </label>
              <input
                id="category-color"
                type="color"
                value={newCategoryColor}
                onChange={(e) => setNewCategoryColor(e.target.value)}
                className="w-20 h-11 rounded border border-border cursor-pointer bg-secondary"
              />
            </div>

            <button
              type="submit"
              className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 rounded-lg font-medium transition-all"
            >
              Create category
            </button>
          </form>
        </div>
      )}

      {/* Transaction Form */}
      {showForm && (
        <div className="bg-card border border-border rounded-xl p-6 mb-8">
          <h2 className="text-xl font-bold text-foreground mb-4">
            Add transaction
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <fieldset>
              <legend className={labelClass}>Type</legend>
              <div className="flex gap-2">
                {(["expense", "income"] as const).map((option) => (
                  <label
                    key={option}
                    className={`flex-1 min-h-[44px] flex items-center justify-center gap-2 px-4 rounded-lg border cursor-pointer capitalize transition-colors ${
                      type === option
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border bg-secondary text-muted-foreground"
                    }`}
                  >
                    <input
                      type="radio"
                      name="transaction-type"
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
              <label htmlFor="transaction-amount" className={labelClass}>
                Amount (€)
              </label>
              <input
                id="transaction-amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value)
                  setFieldErrors((current) => ({ ...current, amount: undefined }))
                }}
                className={`${fieldClass} amount`}
                placeholder="0,00"
                aria-invalid={fieldErrors.amount ? true : undefined}
                aria-describedby={
                  fieldErrors.amount ? "transaction-amount-error" : undefined
                }
                required
              />
              {fieldErrors.amount && (
                <p
                  id="transaction-amount-error"
                  role="alert"
                  className={errorClass}
                >
                  {fieldErrors.amount}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="transaction-category" className={labelClass}>
                Category
              </label>
              <select
                id="transaction-category"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value)
                  setFieldErrors((current) => ({
                    ...current,
                    categoryId: undefined,
                  }))
                }}
                className={fieldClass}
                aria-invalid={fieldErrors.categoryId ? true : undefined}
                aria-describedby={
                  fieldErrors.categoryId ? "transaction-category-error" : undefined
                }
                required
              >
                <option value="">Select a category</option>
                {filteredCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {fieldErrors.categoryId && (
                <p
                  id="transaction-category-error"
                  role="alert"
                  className={errorClass}
                >
                  {fieldErrors.categoryId}
                </p>
              )}
              {filteredCategories.length === 0 && (
                <p className="text-sm text-muted-foreground mt-2">
                  No {type} categories yet. Create one first.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="transaction-description" className={labelClass}>
                Description
              </label>
              <input
                id="transaction-description"
                type="text"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value)
                  setFieldErrors((current) => ({
                    ...current,
                    description: undefined,
                  }))
                }}
                className={fieldClass}
                placeholder="e.g., Weekly groceries"
                aria-invalid={fieldErrors.description ? true : undefined}
                aria-describedby={
                  fieldErrors.description
                    ? "transaction-description-error"
                    : undefined
                }
                required
              />
              {fieldErrors.description && (
                <p
                  id="transaction-description-error"
                  role="alert"
                  className={errorClass}
                >
                  {fieldErrors.description}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="transaction-date" className={labelClass}>
                Date
              </label>
              <input
                id="transaction-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={fieldClass}
                required
              />
            </div>

            <button
              type="submit"
              className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 rounded-lg font-medium transition-all"
            >
              Add transaction
            </button>
          </form>
        </div>
      )}

      {/* Transactions List */}
      <div className="bg-card border border-border rounded-xl p-6">
        <h2 className="text-xl font-bold text-foreground mb-4">
          Recent transactions
        </h2>
        {transactions.length === 0 ? (
          <div className="text-center py-12">
            <svg
              className="w-16 h-16 text-muted-foreground mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
              />
            </svg>
            <p className="text-muted-foreground">
              No transactions yet. Add your first transaction to get started.
            </p>
          </div>
        ) : (
          <>
            <ul className="space-y-3">
              {transactions.map((transaction) => (
                <li
                  key={transaction.id}
                  className="flex items-center justify-between gap-4 p-4 bg-secondary rounded-lg border border-border hover:border-primary/50 transition-all"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className="w-10 h-10 shrink-0 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: transaction.category.color + "20" }}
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
                        {transaction.category.name} •{" "}
                        {new Date(transaction.date).toLocaleDateString("fr-FR")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {/*
                      The sign carries the direction, so the figure itself stays
                      in the text colour. Nothing here depends on telling red
                      from green.
                    */}
                    <p className="amount text-lg font-bold text-foreground">
                      {transaction.type === "income" ? "+" : "−"}
                      {formatEurAbs(transaction.amount)}
                    </p>
                    <button
                      onClick={() => handleDeleteTransaction(transaction)}
                      className="text-muted-foreground hover:text-negative transition-colors p-3 rounded-lg"
                      aria-label={`Delete transaction: ${transaction.description}`}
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

            {cursor && (
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="mt-4 w-full bg-secondary border border-border hover:border-primary/50 text-foreground px-6 py-3 rounded-lg font-medium transition-all disabled:opacity-50"
              >
                {loadingMore ? "Loading…" : "Load more"}
              </button>
            )}
          </>
        )}
      </div>

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}
