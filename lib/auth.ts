import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { headers } from "next/headers"
import { prisma } from "./prisma"
import { clientIp, rateLimit } from "./rate-limit"
import { BCRYPT_COST } from "./password"
import bcrypt from "bcryptjs"

// Compared against when the account doesn't exist, so a missing user and a
// wrong password cost the same time and can't be told apart. Hashed at the same
// cost as a real password — a hand-written constant would fail parsing and
// return early, which is exactly the timing tell we're removing.
const DUMMY_HASH = bcrypt.hashSync("no-account-with-this-password", BCRYPT_COST)

async function loginAllowed(email: string): Promise<boolean> {
  let ip = "unknown"
  try {
    ip = clientIp(await headers())
  } catch {
    // Outside a request scope: fall back to limiting by address alone.
  }
  // Two windows: one stops stuffing a single account, one stops spraying many.
  return (
    rateLimit(`login:email:${email.toLowerCase()}`, 10, 15 * 60 * 1000).ok &&
    rateLimit(`login:ip:${ip}`, 30, 15 * 60 * 1000).ok
  )
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const email = credentials.email as string

        if (!(await loginAllowed(email))) {
          return null
        }

        const user = await prisma.user.findUnique({
          where: { email },
        })

        const passwordMatch = await bcrypt.compare(
          credentials.password as string,
          user?.password ?? DUMMY_HASH
        )

        if (!user || !passwordMatch) {
          return null
        }

        return {
          id: user.id,
          email: user.email,
          name: user.firstName,
          firstName: user.firstName,
        }
      },
    }),
  ],
  // `token.firstName` is a snapshot taken at login: the profile page can change
  // the name afterwards and this copy won't follow. Anything that displays it
  // reads the database instead — the token is for identifying, not for showing.
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.firstName = user.firstName
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.firstName = token.firstName as string
      }
      return session
    },
  },
  pages: {
    signIn: "/auth",
  },
  session: {
    strategy: "jwt",
  },
})
