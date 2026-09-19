import { NextResponse } from "next/server"
import { isUniqueViolation, prisma } from "@/lib/prisma"
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit"
import { BCRYPT_COST, passwordProblem } from "@/lib/password"
import bcrypt from "bcryptjs"

export async function POST(request: Request) {
  try {
    const limit = rateLimit(`signup:${clientIp(request.headers)}`, 5, 60 * 60 * 1000)
    if (!limit.ok) {
      return tooManyRequests(
        limit.retryAfter,
        "Too many accounts created from this network. Try again later."
      )
    }

    const body = await request.json()
    const { email, password, firstName } = body

    // Validate required fields
    if (!email || !password || !firstName) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      )
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      )
    }

    // The client's minLength is cosmetic — curl skips it, so the rule lives here.
    const problem = passwordProblem(password)
    if (problem) {
      return NextResponse.json({ error: problem }, { status: 400 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, BCRYPT_COST)

    // Let the unique constraint decide, so there is no findUnique gap to race
    // through and no separate "does this address exist" probe to time.
    try {
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          createdAt: true,
        },
      })

      return NextResponse.json(
        { message: "User created successfully", user },
        { status: 201 }
      )
    } catch (error) {
      if (isUniqueViolation(error)) {
        // Deliberately does not confirm that the address is registered.
        return NextResponse.json(
          {
            error:
              "We couldn't create that account. If you already have one, log in instead.",
          },
          { status: 409 }
        )
      }
      throw error
    }
  } catch (error) {
    console.error("Signup error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
