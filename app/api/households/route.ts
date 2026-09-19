import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { getMemberships } from "@/lib/household"

const MAX_NAME_LENGTH = 60

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const memberships = await getMemberships(session.user.id)

    return NextResponse.json({
      households: memberships.map((membership) => ({
        id: membership.household.id,
        name: membership.household.name,
        role: membership.role,
        memberCount: membership.household._count.members,
        joinedAt: membership.joinedAt.toISOString(),
      })),
    })
  } catch (error) {
    console.error("List households error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { name } = body

    if (typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { error: "Give the household a name.", field: "name" },
        { status: 400 }
      )
    }

    if (name.trim().length > MAX_NAME_LENGTH) {
      return NextResponse.json(
        {
          error: `Keep the name under ${MAX_NAME_LENGTH} characters.`,
          field: "name",
        },
        { status: 400 }
      )
    }

    // The household and its first membership are one fact, so they're one
    // write: a household with no members would be unreachable by anyone.
    const household = await prisma.household.create({
      data: {
        name: name.trim(),
        members: { create: { userId: session.user.id, role: "admin" } },
      },
      select: { id: true, name: true, createdAt: true },
    })

    return NextResponse.json(
      { message: "Household created", household: { ...household, role: "admin" } },
      { status: 201 }
    )
  } catch (error) {
    console.error("Create household error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
