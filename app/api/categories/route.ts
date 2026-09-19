import { NextResponse } from "next/server"
import { Prisma } from "@prisma/client"
import { isUniqueViolation, prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { getMembership } from "@/lib/household"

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
    const householdId = searchParams.get("householdId")

    // With ?householdId= the caller wants that household's shared categories,
    // which requires belonging to it. Without it, their own.
    if (householdId) {
      const membership = await getMembership(session.user.id, householdId)
      if (!membership) {
        return NextResponse.json(
          { error: "Household not found" },
          { status: 404 }
        )
      }
    }

    const where: Prisma.CategoryWhereInput = {
      ...(householdId ? { householdId } : { userId: session.user.id }),
      ...(type ? { type } : {}),
    }

    const categories = await prisma.category.findMany({
      where,
      orderBy: {
        name: "asc",
      },
    })

    return NextResponse.json(categories)
  } catch (error) {
    console.error("Get categories error:", error)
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
    const { name, type, color, icon, householdId } = body

    // Validate required fields
    if (!name || !type) {
      return NextResponse.json(
        { error: "Name and type are required" },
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

    // A shared category is owned by the household, not by its creator: userId
    // stays null so it doesn't disappear with the person who added it.
    if (householdId !== undefined && householdId !== null) {
      if (typeof householdId !== "string") {
        return NextResponse.json(
          { error: "Invalid household" },
          { status: 400 }
        )
      }
      const membership = await getMembership(session.user.id, householdId)
      if (!membership) {
        return NextResponse.json(
          { error: "Household not found" },
          { status: 404 }
        )
      }
    }

    const owner = householdId
      ? { householdId: householdId as string }
      : { userId: session.user.id }

    // No "does it exist yet" probe: the unique constraint is the only check
    // that can't be raced, and it turns the duplicate into a 409 instead of the
    // 500 the findFirst/create pair produced when two requests crossed.
    try {
      const category = await prisma.category.create({
        data: {
          name,
          type,
          color: color || "#9D4EDD",
          icon: icon || null,
          ...owner,
        },
      })

      return NextResponse.json(
        { message: "Category created successfully", category },
        { status: 201 }
      )
    } catch (error) {
      if (isUniqueViolation(error)) {
        // Scoped to the type, like the constraint: an income "Freelance" and an
        // expense "Freelance" are allowed to coexist.
        return NextResponse.json(
          {
            error: householdId
              ? `This household already has an ${type} category called "${name}".`
              : `You already have an ${type} category called "${name}".`,
          },
          { status: 409 }
        )
      }
      throw error
    }
  } catch (error) {
    console.error("Create category error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}