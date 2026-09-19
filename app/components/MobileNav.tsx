"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { logoIcon, logoutIcon, menuItems } from "./navItems"

/**
 * Below `lg` the sidebar would eat 256px of a 390px screen, so navigation
 * moves to a bottom tab bar — within thumb reach, and 44px minimum targets.
 */
export default function MobileNav() {
  const pathname = usePathname()

  return (
    <>
      {/* Top bar: identity only, the nav lives at the bottom */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 px-4 h-14 bg-card border-b border-border">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <svg
              className="w-5 h-5 text-primary-foreground"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {logoIcon}
            </svg>
          </div>
          <span className="text-lg font-bold text-foreground">Balens</span>
        </Link>
      </header>

      {/* Bottom tab bar */}
      <nav
        aria-label="Main"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-card border-t border-border pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="flex items-stretch">
          {menuItems.map((item) => {
            const isActive = pathname === item.path
            return (
              <li key={item.path} className="flex-1">
                <Link
                  href={item.path}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex flex-col items-center justify-center gap-1 min-h-[56px] px-2 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {item.icon}
                  <span>{item.name}</span>
                </Link>
              </li>
            )
          })}
          <li className="flex-1">
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="flex flex-col items-center justify-center gap-1 min-h-[56px] w-full px-2 py-2 text-xs font-medium text-destructive transition-colors"
            >
              {logoutIcon}
              <span>Logout</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  )
}
