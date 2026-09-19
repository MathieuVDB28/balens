import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import Sidebar from "../components/Sidebar"
import MobileNav from "../components/MobileNav"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session) {
    redirect("/auth")
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <MobileNav />
        {/* pb clears the fixed bottom tab bar on small screens */}
        <main className="flex-1 overflow-auto pb-24 lg:pb-0">{children}</main>
      </div>
    </div>
  )
}
