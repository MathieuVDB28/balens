import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { getMembership } from "@/lib/household"

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const { id } = await params

    const transaction = await prisma.transaction.findUnique({
      where: { id },
      select: { id: true, userId: true, householdId: true },
    })

    if (!transaction) {
      return NextResponse.json(
        { error: "Transaction not found or doesn't belong to user" },
        { status: 404 }
      )
    }

    // The payer can always remove their own row. On a shared one an admin can
    // too, because a wrong shared expense skews everyone else's balance and
    // the person who entered it may not be around to fix it.
    let allowed = transaction.userId === session.user.id

    if (!allowed && transaction.householdId) {
      const membership = await getMembership(
        session.user.id,
        transaction.householdId
      )
      allowed = membership?.role === "admin"
    }

    if (!allowed) {
      return NextResponse.json(
        { error: "Transaction not found or doesn't belong to user" },
        { status: 404 }
      )
    }

    // Delete transaction
    await prisma.transaction.delete({
      where: { id },
    })

    return NextResponse.json(
      { message: "Transaction deleted successfully" },
      { status: 200 }
    )
  } catch (error) {
    console.error("Delete transaction error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}