import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import {
  INVITATION_TTL_MS,
  createInvitationToken,
  getMembership,
  isRole,
} from "@/lib/household"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Params = { params: Promise<{ id: string }> }

/** Where the invited person lands. Derived from the request, so no extra env. */
function acceptUrl(request: Request, token: string) {
  return new URL(`/invite/${token}`, new URL(request.url).origin).toString()
}

export async function GET(request: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const membership = await getMembership(session.user.id, id)

    if (!membership) {
      return NextResponse.json({ error: "Household not found" }, { status: 404 })
    }

    const invitations = await prisma.householdInvitation.findMany({
      where: { householdId: id, acceptedAt: null },
      orderBy: { createdAt: "desc" },
      // Never the tokenHash: nothing outside this module needs it.
      select: {
        id: true,
        email: true,
        role: true,
        expiresAt: true,
        createdAt: true,
        invitedBy: { select: { firstName: true } },
      },
    })

    return NextResponse.json({
      invitations: invitations.map((invitation) => ({
        ...invitation,
        expiresAt: invitation.expiresAt.toISOString(),
        createdAt: invitation.createdAt.toISOString(),
        expired: invitation.expiresAt.getTime() < Date.now(),
      })),
    })
  } catch (error) {
    console.error("List invitations error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const membership = await getMembership(session.user.id, id)

    if (!membership) {
      return NextResponse.json({ error: "Household not found" }, { status: 404 })
    }

    if (membership.role !== "admin") {
      return NextResponse.json(
        { error: "Only an admin can invite people." },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { email, role } = body

    if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
      return NextResponse.json(
        { error: "Enter a valid email address.", field: "email" },
        { status: 400 }
      )
    }

    const address = email.trim().toLowerCase()

    if (role !== undefined && !isRole(role)) {
      return NextResponse.json(
        { error: "Role must be admin or member." },
        { status: 400 }
      )
    }

    // Already in the household: say so rather than send an invitation that
    // would do nothing when accepted.
    const existingMember = await prisma.householdMember.findFirst({
      where: { householdId: id, user: { email: address } },
      select: { user: { select: { firstName: true } } },
    })

    if (existingMember) {
      return NextResponse.json(
        {
          error: `${existingMember.user.firstName} is already in this household.`,
          field: "email",
        },
        { status: 409 }
      )
    }

    const { token, tokenHash } = createInvitationToken()
    const expiresAt = new Date(Date.now() + INVITATION_TTL_MS)

    // Re-inviting the same address replaces the previous invitation, which
    // also invalidates the token that was mailed before.
    const invitation = await prisma.householdInvitation.upsert({
      where: { householdId_email: { householdId: id, email: address } },
      create: {
        householdId: id,
        email: address,
        role: role ?? "member",
        tokenHash,
        expiresAt,
        invitedById: session.user.id,
      },
      update: {
        role: role ?? "member",
        tokenHash,
        expiresAt,
        acceptedAt: null,
        invitedById: session.user.id,
      },
      select: { id: true, email: true, role: true, expiresAt: true },
    })

    const url = acceptUrl(request, token)

    // Delivery is the caller's: the link is returned and the admin sends it
    // however they like. Automatic email needs a domain whose DNS we control
    // (SPF/DKIM), which this project doesn't have — a *.vercel.app subdomain
    // can't be verified. The day one exists, mail `url` to `address` here and
    // flip `delivered`; nothing else has to change, because the invitation is
    // already a real record with a real token.
    return NextResponse.json(
      {
        message: "Invitation created",
        invitation: {
          ...invitation,
          expiresAt: invitation.expiresAt.toISOString(),
        },
        url,
        delivered: false,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Create invitation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
