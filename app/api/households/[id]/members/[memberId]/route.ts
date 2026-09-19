import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { getMembership, isRole } from "@/lib/household"

type Params = { params: Promise<{ id: string; memberId: string }> }

/** True when demoting or removing this member would leave nobody in charge. */
async function isLastAdmin(householdId: string, memberId: string) {
  const member = await prisma.householdMember.findUnique({
    where: { id: memberId },
    select: { role: true },
  })
  if (member?.role !== "admin") return false

  const admins = await prisma.householdMember.count({
    where: { householdId, role: "admin" },
  })
  return admins <= 1
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id, memberId } = await params
    const membership = await getMembership(session.user.id, id)

    if (!membership) {
      return NextResponse.json({ error: "Household not found" }, { status: 404 })
    }

    if (membership.role !== "admin") {
      return NextResponse.json(
        { error: "Only an admin can change roles." },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { role } = body

    if (!isRole(role)) {
      return NextResponse.json(
        { error: "Role must be admin or member." },
        { status: 400 }
      )
    }

    const target = await prisma.householdMember.findFirst({
      where: { id: memberId, householdId: id },
      select: { id: true },
    })

    if (!target) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 })
    }

    if (role === "member" && (await isLastAdmin(id, memberId))) {
      return NextResponse.json(
        {
          error:
            "This is the only admin. Promote someone else first, or the household would have nobody who can manage it.",
        },
        { status: 409 }
      )
    }

    const member = await prisma.householdMember.update({
      where: { id: memberId },
      data: { role },
      select: {
        id: true,
        role: true,
        user: { select: { id: true, firstName: true } },
      },
    })

    return NextResponse.json({ message: "Role updated", member })
  } catch (error) {
    console.error("Update member error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

/** Removes a member — an admin removing someone, or anyone leaving. */
export async function DELETE(request: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id, memberId } = await params
    const membership = await getMembership(session.user.id, id)

    if (!membership) {
      return NextResponse.json({ error: "Household not found" }, { status: 404 })
    }

    const target = await prisma.householdMember.findFirst({
      where: { id: memberId, householdId: id },
      select: { id: true, userId: true },
    })

    if (!target) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 })
    }

    const isSelf = target.userId === session.user.id

    if (!isSelf && membership.role !== "admin") {
      return NextResponse.json(
        { error: "Only an admin can remove someone else." },
        { status: 403 }
      )
    }

    if (await isLastAdmin(id, memberId)) {
      return NextResponse.json(
        {
          error: isSelf
            ? "You're the only admin. Promote someone else before you leave, or delete the household."
            : "That's the only admin. Promote someone else first.",
        },
        { status: 409 }
      )
    }

    // The member's shared transactions stay in the household: the money was
    // spent, and deleting the history would silently change everyone's balance.
    await prisma.householdMember.delete({ where: { id: memberId } })

    return NextResponse.json({
      message: isSelf ? "You left the household" : "Member removed",
    })
  } catch (error) {
    console.error("Remove member error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
