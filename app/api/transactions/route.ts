import { NextResponse } from "next/server"
import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { parseAmount } from "@/lib/money"
import { getMembership, splitEvenly } from "@/lib/household"
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  serializeTransaction,
  transactionSelect,
} from "@/lib/transactions"

export async function GET(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get("type") // "income" or "expense"
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const cursor = searchParams.get("cursor")
    const householdId = searchParams.get("householdId")

    if (householdId) {
      const membership = await getMembership(session.user.id, householdId)
      if (!membership) {
        return NextResponse.json(
          { error: "Household not found" },
          { status: 404 }
        )
      }
    }

    const requestedLimit = Number(searchParams.get("limit"))
    const limit =
      Number.isFinite(requestedLimit) && requestedLimit > 0
        ? Math.min(requestedLimit, MAX_PAGE_SIZE)
        : DEFAULT_PAGE_SIZE

    const where: Prisma.TransactionWhereInput = {
      // A household's ledger is everyone's rows; the personal one is only the
      // caller's, and only the rows that aren't shared.
      ...(householdId
        ? { householdId }
        : { userId: session.user.id, householdId: null }),
      ...(type ? { type } : {}),
      ...(startDate || endDate
        ? {
            date: {
              ...(startDate ? { gte: new Date(startDate) } : {}),
              ...(endDate ? { lte: new Date(endDate) } : {}),
            },
          }
        : {}),
    }

    // One row over the limit tells us whether another page exists without a
    // second count query.
    const rows = await prisma.transaction.findMany({
      where,
      select: transactionSelect,
      // date alone isn't unique, so the cursor needs id as a tiebreaker
      orderBy: [{ date: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    })

    const hasMore = rows.length > limit
    const page = hasMore ? rows.slice(0, limit) : rows

    return NextResponse.json({
      transactions: page.map(serializeTransaction),
      nextCursor: hasMore ? page[page.length - 1].id : null,
    })
  } catch (error) {
    console.error("Get transactions error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { amount, type, description, categoryId, date, householdId, splitWith } = body

    // Validate required fields
    if (!amount || !type || !description || !categoryId) {
      return NextResponse.json(
        { error: "Amount, type, description, and category are required" },
        { status: 400 }
      )
    }

    // Validate type
    if (type !== "income" && type !== "expense") {
      return NextResponse.json(
        { error: "Type must be either 'income' or 'expense'" },
        { status: 400 }
      )
    }

    // Validate amount
    const parsedAmount = parseAmount(amount)
    if (!parsedAmount) {
      return NextResponse.json(
        { error: "Amount must be a positive number" },
        { status: 400 }
      )
    }

    // A shared transaction needs a shared category, and membership to book it.
    let memberIds: string[] = []

    if (householdId !== undefined && householdId !== null) {
      if (typeof householdId !== "string") {
        return NextResponse.json({ error: "Invalid household" }, { status: 400 })
      }

      const membership = await getMembership(session.user.id, householdId)
      if (!membership) {
        return NextResponse.json(
          { error: "Household not found" },
          { status: 404 }
        )
      }

      const members = await prisma.householdMember.findMany({
        where: { householdId },
        select: { userId: true },
      })
      memberIds = members.map((member) => member.userId)
    }

    // Verify the category exists and is owned by whoever this transaction is for
    const category = await prisma.category.findFirst({
      where: householdId
        ? { id: categoryId, householdId }
        : { id: categoryId, userId: session.user.id },
    })

    if (!category) {
      return NextResponse.json(
        {
          error: householdId
            ? "Pick a category that belongs to this household."
            : "Category not found or doesn't belong to user",
        },
        { status: 404 }
      )
    }

    // The category owns the type. The client still sends one, so reject a
    // mismatch loudly instead of silently overriding it — an income booked
    // against an expense category makes the balance wrong with nothing to show
    // for it.
    if (type !== category.type) {
      return NextResponse.json(
        {
          error: `This category records ${category.type}s. Pick a category that records ${type}s, or change the type.`,
        },
        { status: 400 }
      )
    }

    // Who carries the cost. Defaults to everyone; a subset is allowed as long
    // as they're all in the household. Income isn't split — nobody owes a share
    // of money coming in.
    let shareUserIds: string[] = []

    if (householdId && category.type === "expense") {
      if (splitWith === undefined || splitWith === null) {
        shareUserIds = memberIds
      } else if (
        Array.isArray(splitWith) &&
        splitWith.every((id) => typeof id === "string")
      ) {
        const unknown = splitWith.filter((id) => !memberIds.includes(id))
        if (unknown.length > 0) {
          return NextResponse.json(
            { error: "Split between members of this household only." },
            { status: 400 }
          )
        }
        shareUserIds = splitWith.length > 0 ? splitWith : memberIds
      } else {
        return NextResponse.json(
          { error: "Invalid split" },
          { status: 400 }
        )
      }
    }

    const transaction = await prisma.transaction.create({
      data: {
        amount: parsedAmount,
        type: category.type,
        description,
        date: date ? new Date(date) : new Date(),
        categoryId,
        userId: session.user.id,
        ...(householdId ? { householdId } : {}),
        ...(shareUserIds.length > 0
          ? { shares: { create: splitEvenly(parsedAmount, shareUserIds) } }
          : {}),
      },
      select: transactionSelect,
    })

    return NextResponse.json(
      {
        message: "Transaction created successfully",
        transaction: serializeTransaction(transaction),
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Create transaction error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
