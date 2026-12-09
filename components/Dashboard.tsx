"use client";

// Place at: components/Dashboard.tsx  (app/page.tsx stays as it is)

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthActions } from "@convex-dev/auth/react";
import { Preloaded, usePreloadedQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

import { Button } from "@/components/ui/button";
import { ParticipantsManager } from "@/components/ParticipantsManager";

import { LogOut, ScanLine, Upload } from "lucide-react";

export function Dashboard({
  preloaded,
}: {
  preloaded: Preloaded<typeof api.currentUser.loggedInUser>;
}) {
  const user = usePreloadedQuery(preloaded);
  const { signOut } = useAuthActions();
  const router = useRouter();

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-3">
          <div className="min-w-0">
            <h1 className="text-base font-semibold tracking-tight">
              Dashboard
            </h1>
            <p className="truncate text-xs text-muted-foreground">
              {user?.username ?? "…"}
            </p>
          </div>

          {/* Icon-only on mobile, labels from sm up */}
          <nav className="flex items-center gap-1.5">
            <Button variant="outline" size="sm">
              <Link href="/scan" aria-label="Open scanner">
                <ScanLine />
                <span className="hidden sm:inline">Scanner</span>
              </Link>
            </Button>

            <Button variant="outline" size="sm">
              <Link href="/participants/upload" aria-label="Import CSV">
                <Upload />
                <span className="hidden sm:inline">Import</span>
              </Link>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              aria-label="Sign out"
              onClick={async () => {
                await signOut();
                router.push("/signin");
              }}
            >
              <LogOut />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-5">
        <ParticipantsManager />
      </main>
    </div>
  );
}
