import Link from "next/link"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { readInvitation } from "@/lib/invitations"
import AcceptInvitation from "./AcceptInvitation"

export const metadata = {
  title: "Household invitation · Balens",
}

/** Public on purpose: the invited person may not have an account yet. */
export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const invitation = await readInvitation(token)
  const session = await auth()

  const viewer = session?.user?.id
    ? await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { email: true, firstName: true },
      })
    : null

  const shell = (children: React.ReactNode) => (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-card border border-border rounded-xl p-6">
        {children}
      </div>
    </div>
  )

  if (!invitation) {
    return shell(
      <>
        <h1 className="text-2xl font-bold text-foreground mb-2">
          This invitation doesn&rsquo;t exist
        </h1>
        <p className="text-muted-foreground mb-6">
          The link may have been revoked, or already used. Ask whoever invited
          you to send a new one.
        </p>
        <Link href="/" className="text-primary font-medium hover:underline">
          Go to Balens
        </Link>
      </>
    )
  }

  if (invitation.problem) {
    return shell(
      <>
        <h1 className="text-2xl font-bold text-foreground mb-2">
          {invitation.problem === "used"
            ? "This invitation has already been used"
            : "This invitation has expired"}
        </h1>
        <p className="text-muted-foreground mb-6">
          {invitation.problem === "used"
            ? `Someone already joined ${invitation.householdName} with this link.`
            : `Invitations to ${invitation.householdName} are valid for seven days. Ask ${invitation.invitedByName} for a new one.`}
        </p>
        <Link href="/" className="text-primary font-medium hover:underline">
          Go to Balens
        </Link>
      </>
    )
  }

  const header = (
    <>
      <p className="text-sm font-medium text-primary mb-2">
        Invitation to a household
      </p>
      <h1 className="text-2xl font-bold text-foreground mb-2">
        {invitation.invitedByName} invited you to {invitation.householdName}
      </h1>
      <p className="text-muted-foreground mb-6">
        You&rsquo;ll share a budget: everyone records what they paid, and Balens
        works out who owes whom. You&rsquo;ll join as {invitation.role}.
      </p>
    </>
  )

  // Not signed in: the address is the one thing that has to match, so say it.
  if (!viewer) {
    return shell(
      <>
        {header}
        <p className="text-foreground mb-4">
          Log in as <b>{invitation.email}</b> to accept — or create an account
          with that address if you don&rsquo;t have one yet.
        </p>
        <Link
          href={`/auth?callbackUrl=${encodeURIComponent(`/invite/${token}`)}`}
          className="inline-flex items-center justify-center min-h-[44px] bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 rounded-lg font-medium transition-all"
        >
          Log in or sign up
        </Link>
      </>
    )
  }

  if (viewer.email.toLowerCase() !== invitation.email.toLowerCase()) {
    return shell(
      <>
        {header}
        <p className="text-foreground mb-2">
          You&rsquo;re signed in as <b>{viewer.email}</b>, but this invitation
          was sent to <b>{invitation.email}</b>.
        </p>
        <p className="text-muted-foreground mb-6">
          Log in with that address to accept it, or ask{" "}
          {invitation.invitedByName} to re-send the invitation to{" "}
          {viewer.email}.
        </p>
        <Link
          href="/dashboard"
          className="text-primary font-medium hover:underline"
        >
          Back to your dashboard
        </Link>
      </>
    )
  }

  return shell(
    <>
      {header}
      <AcceptInvitation token={token} householdName={invitation.householdName} />
    </>
  )
}
