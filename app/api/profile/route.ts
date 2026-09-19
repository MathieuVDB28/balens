import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { auth } from "@/lib/auth"
import { isUniqueViolation, prisma } from "@/lib/prisma"
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_NAME_LENGTH = 80

/** The account as the profile page shows it. Never the password hash. */
const profileSelect = {
  id: true,
  email: true,
  firstName: true,
  createdAt: true,
} as const

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: profileSelect,
    })

    if (!user) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 })
    }

    return NextResponse.json({ user })
  } catch (error) {
    console.error("Get profile error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { firstName, email } = body

    const data: { firstName?: string; email?: string } = {}

    if (firstName !== undefined) {
      if (typeof firstName !== "string" || !firstName.trim()) {
        return NextResponse.json(
          { error: "Enter the name you want to be called by.", field: "firstName" },
          { status: 400 }
        )
      }
      if (firstName.trim().length > MAX_NAME_LENGTH) {
        return NextResponse.json(
          {
            error: `Keep the name under ${MAX_NAME_LENGTH} characters.`,
            field: "firstName",
          },
          { status: 400 }
        )
      }
      data.firstName = firstName.trim()
    }

    if (email !== undefined) {
      if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
        return NextResponse.json(
          { error: "Enter a valid email address.", field: "email" },
          { status: 400 }
        )
      }
      data.email = email.trim()
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 })
    }

    try {
      const user = await prisma.user.update({
        where: { id: session.user.id },
        data,
        select: profileSelect,
      })

      return NextResponse.json({ message: "Profile updated", user })
    } catch (error) {
      if (isUniqueViolation(error)) {
        // Unlike signup, this one names the problem: the person is already
        // signed in as themselves, so it tells them nothing they can't learn
        // by trying to log in with that address.
        return NextResponse.json(
          { error: "That email address is already in use.", field: "email" },
          { status: 409 }
        )
      }
      throw error
    }
  } catch (error) {
    console.error("Update profile error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

/**
 * Deletes the account and, by cascade, every category and transaction attached
 * to it. Gated on the password: a session cookie on an unlocked laptop
 * shouldn't be enough to erase someone's financial records.
 */
export async function DELETE(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const limit = rateLimit(
      `profile:delete:${clientIp(request.headers)}`,
      10,
      15 * 60 * 1000
    )
    if (!limit.ok) {
      return tooManyRequests(limit.retryAfter, "Too many attempts. Try again later.")
    }

    const body = await request.json()
    const { password } = body

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, password: true },
    })

    if (!user) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 })
    }

    if (
      typeof password !== "string" ||
      !(await bcrypt.compare(password, user.password))
    ) {
      return NextResponse.json(
        { error: "That password isn't right.", field: "password" },
        { status: 403 }
      )
    }

    await prisma.user.delete({ where: { id: user.id } })

    return NextResponse.json({ message: "Account deleted" })
  } catch (error) {
    console.error("Delete account error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
