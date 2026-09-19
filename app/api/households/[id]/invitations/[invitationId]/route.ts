import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { getMembership } from "@/lib/household"

type Params = { params: Promise<{ id: string; invitationId: string }> }

/** Revokes a pending invitation: the mailed link stops working immediately. */
export async function DELETE(request: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id, invitationId } = await params
    const membership = await getMembership(session.user.id, id)

    if (!membership) {
      return NextResponse.json({ error: "Household not found" }, { status: 404 })
    }

    if (membership.role !== "admin") {
      return NextResponse.json(
        { error: "Only an admin can revoke an invitation." },
        { status: 403 }
      )
    }

    const invitation = await prisma.householdInvitation.findFirst({
      where: { id: invitationId, householdId: id },
      select: { id: true },
    })

    if (!invitation) {
      return NextResponse.json(
        { error: "Invitation not found" },
        { status: 404 }
      )
    }

    await prisma.householdInvitation.delete({ where: { id: invitationId } })

    return NextResponse.json({ message: "Invitation revoked" })
  } catch (error) {
    console.error("Revoke invitation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
