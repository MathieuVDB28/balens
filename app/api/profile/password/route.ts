import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { BCRYPT_COST, passwordProblem } from "@/lib/password"
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit"

export async function PUT(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Guessing the current password from inside a session is still guessing.
    const limit = rateLimit(
      `profile:password:${session.user.id}`,
      10,
      15 * 60 * 1000
    )
    if (!limit.ok) {
      return tooManyRequests(
        limit.retryAfter,
        "Too many attempts. Try again later."
      )
    }
    rateLimit(`profile:password:ip:${clientIp(request.headers)}`, 30, 15 * 60 * 1000)

    const body = await request.json()
    const { currentPassword, newPassword } = body

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, password: true },
    })

    if (!user) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 })
    }

    if (
      typeof currentPassword !== "string" ||
      !(await bcrypt.compare(currentPassword, user.password))
    ) {
      return NextResponse.json(
        { error: "That isn't your current password.", field: "currentPassword" },
        { status: 403 }
      )
    }

    const problem = passwordProblem(newPassword)
    if (problem) {
      return NextResponse.json(
        { error: problem, field: "newPassword" },
        { status: 400 }
      )
    }

    if (await bcrypt.compare(newPassword as string, user.password)) {
      return NextResponse.json(
        {
          error: "That's the password you already have. Choose a different one.",
          field: "newPassword",
        },
        { status: 400 }
      )
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { password: await bcrypt.hash(newPassword as string, BCRYPT_COST) },
    })

    return NextResponse.json({ message: "Password changed" })
  } catch (error) {
    console.error("Change password error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
