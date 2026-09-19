import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { getHouseholdOverview, getMembership } from "@/lib/household"

const MAX_NAME_LENGTH = 60

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const membership = await getMembership(session.user.id, id)

    // Same answer whether the household doesn't exist or isn't theirs: no
    // probing the id space for households that exist.
    if (!membership) {
      return NextResponse.json({ error: "Household not found" }, { status: 404 })
    }

    const overview = await getHouseholdOverview(id, membership.role)
    if (!overview) {
      return NextResponse.json({ error: "Household not found" }, { status: 404 })
    }

    return NextResponse.json({ household: overview })
  } catch (error) {
    console.error("Get household error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
        { error: "Only an admin can rename the household." },
        { status: 403 }
      )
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

    const household = await prisma.household.update({
      where: { id },
      data: { name: name.trim() },
      select: { id: true, name: true },
    })

    return NextResponse.json({ message: "Household renamed", household })
  } catch (error) {
    console.error("Rename household error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

/**
 * Deletes the household. Shared categories and shared transactions go with it,
 * by cascade — which is why the caller is told the counts first, on the page.
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
        { error: "Only an admin can delete the household." },
        { status: 403 }
      )
    }

    await prisma.household.delete({ where: { id } })

    return NextResponse.json({ message: "Household deleted" })
  } catch (error) {
    console.error("Delete household error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
