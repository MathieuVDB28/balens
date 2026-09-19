import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { hashInvitationToken } from "@/lib/household"
import { readInvitation } from "@/lib/invitations"

type Params = { params: Promise<{ token: string }> }

export async function GET(request: Request, { params }: Params) {
  try {
    const { token } = await params
    const invitation = await readInvitation(token)

    if (!invitation) {
      return NextResponse.json({ error: "Invitation not found" }, { status: 404 })
    }

    return NextResponse.json({ invitation })
  } catch (error) {
    console.error("Read invitation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

/**
 * Accepts an invitation. The token proves the link was received; the session's
 * address has to be the invited one, so a forwarded link doesn't let a third
 * party into someone's household finances.
 */
export async function POST(request: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Log in to accept this invitation." },
        { status: 401 }
      )
    }

    const { token } = await params
    const record = await prisma.householdInvitation.findUnique({
      where: { tokenHash: hashInvitationToken(token) },
      select: {
        id: true,
        email: true,
        role: true,
        expiresAt: true,
        acceptedAt: true,
        householdId: true,
        household: { select: { name: true } },
      },
    })

    if (!record) {
      return NextResponse.json({ error: "Invitation not found" }, { status: 404 })
    }

    if (record.acceptedAt) {
      return NextResponse.json(
        { error: "This invitation has already been used." },
        { status: 409 }
      )
    }

    if (record.expiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { error: "This invitation has expired. Ask for a new one." },
        { status: 410 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { email: true },
    })

    if (!user || user.email.toLowerCase() !== record.email.toLowerCase()) {
      return NextResponse.json(
        {
          error: `This invitation was sent to ${record.email}. Log in with that address to accept it.`,
        },
        { status: 403 }
      )
    }

    // Joining and consuming the invitation are one fact: a crash between the
    // two would leave a live token for someone who is already a member.
    await prisma.$transaction([
      prisma.householdMember.upsert({
        where: {
          householdId_userId: {
            householdId: record.householdId,
            userId: session.user.id,
          },
        },
        create: {
          householdId: record.householdId,
          userId: session.user.id,
          role: record.role,
        },
        update: {},
      }),
      prisma.householdInvitation.update({
        where: { id: record.id },
        data: { acceptedAt: new Date() },
      }),
    ])

    return NextResponse.json({
      message: `You joined ${record.household.name}`,
      householdId: record.householdId,
    })
  } catch (error) {
    console.error("Accept invitation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
