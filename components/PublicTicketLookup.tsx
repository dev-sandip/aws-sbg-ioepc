"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { EventTicketCard } from "@/components/EventTicketCard";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Clock, Mail, Search, Ticket, UserX, X } from "lucide-react";

const ALL_ACCESS = ["event", "food", "goodies"];

function accessLabel(access?: string[]) {
  if (!access || access.length === 0) return "Event Pass";
  if (ALL_ACCESS.every((a) => access.includes(a))) return "Full Access";
  return access.map((a) => a[0].toUpperCase() + a.slice(1)).join(" + ");
}

export function PublicTicketLookup({
  initialEmail,
}: {
  initialEmail?: string;
}) {
  const router = useRouter();
  const [emailInput, setEmailInput] = useState(initialEmail ?? "");

  const activeEmail = initialEmail?.trim().toLowerCase() ?? "";

  const ticket = useQuery(
    api.participants.getPublicTicketByEmail,
    activeEmail ? { email: activeEmail } : "skip",
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = emailInput.trim().toLowerCase();
    if (!cleaned) return;
    router.push(`/download?email=${encodeURIComponent(cleaned)}`);
  }

  function handleReset() {
    setEmailInput("");
    router.push("/download");
  }

  // State 1: No email in URL -> lookup form
  if (!activeEmail) {
    return (
      <Card className="w-full max-w-md border-border/60 shadow-lg">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Ticket className="size-6" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-xl font-bold tracking-tight sm:text-2xl">
              Get your event pass
            </CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              Enter your registered email to view and download your{" "}
              <span className="font-medium text-foreground">
                AWS Community Day Dharan
              </span>{" "}
              ticket.
            </CardDescription>
          </div>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-2">
            <Label
              htmlFor="email"
              className="text-xs font-medium uppercase tracking-wider text-muted-foreground"
            >
              Registered email
            </Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                inputMode="email"
                required
                autoComplete="email"
                autoCapitalize="none"
                placeholder="you@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="h-12 pr-10 pl-10 text-base"
              />
              {emailInput && (
                <button
                  type="button"
                  onClick={() => setEmailInput("")}
                  aria-label="Clear email"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-sm p-2 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </CardContent>

          <CardFooter className="pt-4">
            <Button type="submit" size="lg" className="h-12 w-full font-medium">
              <Search />
              Find my ticket
            </Button>
          </CardFooter>
        </form>
      </Card>
    );
  }

  // State 2: Loading
  if (ticket === undefined) {
    return (
      <Card className="w-full max-w-md overflow-hidden border-border/60 shadow-lg">
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="h-5 w-32 animate-pulse rounded-md bg-muted" />
            <div className="h-5 w-16 animate-pulse rounded-full bg-muted" />
          </div>
          <div className="space-y-2">
            <div className="h-7 w-48 animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-36 animate-pulse rounded-md bg-muted" />
          </div>
          <div className="border-t border-dashed pt-5">
            <div className="mx-auto size-40 animate-pulse rounded-xl bg-muted" />
          </div>
          <p className="truncate text-center text-xs text-muted-foreground">
            Looking up pass for {activeEmail}...
          </p>
        </CardContent>
      </Card>
    );
  }

  // State 3: Not found
  if (ticket === null) {
    return (
      <Card className="w-full max-w-md border-border/60 text-center shadow-lg">
        <CardHeader className="space-y-3">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <UserX className="size-6" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-xl">No ticket found</CardTitle>
            <CardDescription className="leading-relaxed">
              We couldn&apos;t find a registration matching{" "}
              <span className="font-medium break-all text-foreground">
                {activeEmail}
              </span>
              . Check for typos or try another address.
            </CardDescription>
          </div>
        </CardHeader>
        <CardFooter>
          <Button
            variant="outline"
            onClick={handleReset}
            className="h-11 w-full"
          >
            <ArrowLeft />
            Try another email
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // State 4: RSVP pending
  if (!ticket.rsvp || !ticket.qrToken) {
    return (
      <Card className="w-full max-w-md border-border/60 text-center shadow-lg">
        <CardHeader className="space-y-3">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Clock className="size-6" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-xl">RSVP confirmation pending</CardTitle>
            <CardDescription className="leading-relaxed">
              Hi{" "}
              <span className="font-medium text-foreground">{ticket.name}</span>
              , your registration is on file. Your QR pass will appear here once
              your RSVP is confirmed.
            </CardDescription>
          </div>
        </CardHeader>
        <CardFooter>
          <Button
            variant="outline"
            onClick={handleReset}
            className="h-11 w-full"
          >
            <ArrowLeft />
            Use a different email
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // State 5: Confirmed -> ticket
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-3">
      <EventTicketCard
        attendeeName={ticket.name}
        institute={ticket.institute}
        ticketType={accessLabel(ticket.hasAccessTo)}
        ticketId={
          ticket.ticketId ?? `#${ticket.qrToken.slice(0, 8).toUpperCase()}`
        }
        qrToken={ticket.qrToken}
        date="19"
        month="Dec"
        time="10:00 AM — 5:00 PM"
        location="Dharan Kitchen , Bargachhi Dharan Sunsari, Nepal"
      />

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleReset}
        className="text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft />
        Look up a different email
      </Button>
    </div>
  );
}
