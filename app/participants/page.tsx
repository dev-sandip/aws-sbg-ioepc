"use client";

// Place at: app/participants/page.tsx

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ParticipantsManager } from "@/components/ParticipantsManager";
import { ArrowLeft } from "lucide-react";

export default function ParticipantsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-5 px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-4">
      <header className="flex items-center gap-2">
        <Button variant="ghost" size="icon">
          <Link href="/" aria-label="Back to dashboard">
            <ArrowLeft />
          </Link>
        </Button>

        <div>
          <h1 className="text-base font-semibold tracking-tight">
            Participants
          </h1>
          <p className="text-xs text-muted-foreground">
            Insights, check-in progress and QR passes.
          </p>
        </div>
      </header>

      <ParticipantsManager />
    </main>
  );
}
