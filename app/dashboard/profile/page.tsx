import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import ProfileClient from "./ProfileClient"

export default async function ProfilePage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth")

  // Read from the database, not from the session: the session is a JWT minted
  // at login, so it would still show the old name right after an edit.
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, firstName: true, createdAt: true },
  })

  if (!user) redirect("/auth")

  const [categories, transactions] = await Promise.all([
    prisma.category.count({ where: { userId: session.user.id } }),
    prisma.transaction.count({ where: { userId: session.user.id } }),
  ])

  return (
    <ProfileClient
      email={user.email}
      firstName={user.firstName}
      memberSince={user.createdAt.toISOString()}
      counts={{ categories, transactions }}
    />
  )
}
