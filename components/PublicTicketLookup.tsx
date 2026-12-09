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

  // State 1: No email in URL -> Show "Get Your Ticket" form
  if (!activeEmail) {
    return (
      <Card className="w-full max-w-md border-border/60 shadow-lg">
        <CardHeader className="space-y-3 pb-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Ticket className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-2xl font-bold tracking-tight">
              Get Your Event Pass
            </CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              Enter your registered email address to view and download your{" "}
              <span className="font-medium text-foreground">
                AWS Community Day Dharan
              </span>{" "}
              ticket.
            </CardDescription>
          </div>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label
                htmlFor="email"
                className="text-xs font-medium uppercase tracking-wider text-muted-foreground"
              >
                Registered Email
              </Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="h-11 pr-9 pl-10"
                />
                {emailInput && (
                  <button
                    type="button"
                    onClick={() => setEmailInput("")}
                    aria-label="Clear email"
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </CardContent>

          <CardFooter className="pt-2">
            <Button type="submit" size="lg" className="h-11 w-full font-medium">
              <Search className="mr-2 h-4 w-4" />
              Find My Ticket
            </Button>
          </CardFooter>
        </form>
      </Card>
    );
  }

  // State 2: Loading Convex query -> Ticket-shaped Skeleton
  if (ticket === undefined) {
    return (
      <Card className="w-full max-w-md overflow-hidden border-border/60 shadow-lg">
        <CardContent className="space-y-5 p-6">
          <div className="flex items-center justify-between">
            <div className="h-5 w-32 animate-pulse rounded-md bg-muted" />
            <div className="h-5 w-16 animate-pulse rounded-full bg-muted" />
          </div>
          <div className="space-y-2">
            <div className="h-7 w-48 animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-36 animate-pulse rounded-md bg-muted" />
          </div>
          <div className="border-t border-dashed border-border pt-5">
            <div className="mx-auto h-40 w-40 animate-pulse rounded-xl bg-muted" />
          </div>
          <p className="text-center text-xs text-muted-foreground">
            Looking up pass for {activeEmail}...
          </p>
        </CardContent>
      </Card>
    );
  }

  // State 3: Email not found
  if (ticket === null) {
    return (
      <Card className="w-full max-w-md border-border/60 text-center shadow-lg">
        <CardHeader className="space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <UserX className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-xl">No Ticket Found</CardTitle>
            <CardDescription className="leading-relaxed">
              We couldn&apos;t find a registration matching{" "}
              <span className="font-medium break-all text-foreground">
                {activeEmail}
              </span>
              . Double-check for typos or try another address.
            </CardDescription>
          </div>
        </CardHeader>
        <CardFooter className="justify-center pt-2">
          <Button variant="outline" onClick={handleReset} className="w-full">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Try Another Email
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // State 4: Registered, but RSVP is not confirmed yet
  if (!ticket.rsvp || !ticket.qrToken) {
    return (
      <Card className="w-full max-w-md border-border/60 text-center shadow-lg">
        <CardHeader className="space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Clock className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-xl">RSVP Confirmation Pending</CardTitle>
            <CardDescription className="leading-relaxed">
              Hi{" "}
              <span className="font-medium text-foreground">{ticket.name}</span>
              , your registration is on file. Your downloadable QR pass will
              appear here once your RSVP is confirmed.
            </CardDescription>
          </div>
        </CardHeader>
        <CardFooter className="justify-center pt-2">
          <Button variant="outline" onClick={handleReset} className="w-full">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Use a Different Email
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // State 5: Confirmed RSVP -> Render Downloadable Event Ticket Card
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <EventTicketCard
        attendeeName={ticket.name}
        institute={ticket.institute}
        ticketType={
          ticket.hasAccessTo ? `${ticket.hasAccessTo} Access` : "Event Pass"
        }
        ticketId={`#${ticket.qrToken.slice(0, 8).toUpperCase()}`}
        qrToken={ticket.qrToken}
        date="14"
        month="Jun"
        time="10:00 AM — 5:00 PM"
        location="IOE Purwanchal Campus, Dharan"
      />

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleReset}
        className="text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Look up a different email
      </Button>
    </div>
  );
}
