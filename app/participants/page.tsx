"use client";

import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { Building2, KeyRound, QrCode, ScanLine, Users } from "lucide-react";

export default function ParticipantsPage() {
  const participants = useQuery(api.participants.listParticipants);
  const backfillTokens = useMutation(api.participants.backfillMissingQrTokens);

  if (participants === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <p className="text-sm text-muted-foreground">Loading participants...</p>
      </main>
    );
  }

  const missingTokenCount = participants.filter((p) => !p.qrToken).length;

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Participants
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Manage attendees, check-in progress, and QR passes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {missingTokenCount > 0 && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => backfillTokens()}
            >
              <KeyRound className="mr-1.5 h-3.5 w-3.5" />
              Generate Missing ({missingTokenCount})
            </Button>
          )}

          <Button size="sm">
            <Link href="/scan">
              <ScanLine className="mr-1.5 h-4 w-4" />
              Open Scanner
            </Link>
          </Button>

          <Badge variant="secondary" className="shrink-0">
            {participants.length} total
          </Badge>
        </div>
      </div>

      {/* Empty State */}
      {participants.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center sm:p-12">
          <p className="text-sm text-muted-foreground">
            No participants found.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile View: Stacked Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {participants.map((participant) => (
              <Card key={participant._id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">
                        {participant.name}
                      </CardTitle>

                      <CardDescription className="truncate text-xs">
                        {participant.email}
                      </CardDescription>
                    </div>

                    <Badge
                      variant={participant.rsvp ? "default" : "outline"}
                      className="shrink-0"
                    >
                      {participant.rsvp ? "RSVP: Yes" : "RSVP: No"}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-2.5 pb-3 text-xs text-muted-foreground">
                  {participant.institute && (
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{participant.institute}</span>
                    </div>
                  )}

                  {/* Sequential Progress Badges */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <Badge
                      variant={participant.checkedInAt ? "default" : "outline"}
                      className="text-[11px]"
                    >
                      Event {participant.checkedInAt ? "✓" : "—"}
                    </Badge>

                    <Badge
                      variant={
                        participant.foodClaimedAt ? "default" : "outline"
                      }
                      className="text-[11px]"
                    >
                      Food {participant.foodClaimedAt ? "✓" : "—"}
                    </Badge>

                    <Badge
                      variant={
                        participant.goodiesClaimedAt ? "default" : "outline"
                      }
                      className="text-[11px]"
                    >
                      Goodies {participant.goodiesClaimedAt ? "✓" : "—"}
                    </Badge>
                  </div>
                </CardContent>

                <CardFooter className="pt-0">
                  {participant.rsvp ? (
                    <Button size="sm" className="w-full">
                      <Link
                        href={`/ticket/${participant._id}`}
                        className="inline-flex items-center justify-center gap-1.5"
                      >
                        <QrCode className="h-4 w-4" />
                        <span>View QR Pass</span>
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="w-full"
                      disabled
                    >
                      No RSVP
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>

          {/* Desktop View: Full Table */}
          <div className="hidden rounded-md border md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Institute</TableHead>
                  <TableHead>RSVP</TableHead>
                  <TableHead>Checkpoints</TableHead>
                  <TableHead className="text-right">Ticket</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {participants.map((participant) => (
                  <TableRow key={participant._id}>
                    <TableCell className="font-medium">
                      {participant.name}
                    </TableCell>

                    <TableCell className="text-muted-foreground">
                      {participant.email}
                    </TableCell>

                    <TableCell>{participant.institute ?? "—"}</TableCell>

                    <TableCell>
                      <Badge variant={participant.rsvp ? "default" : "outline"}>
                        {participant.rsvp ? "Yes" : "No"}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            participant.checkedInAt ? "default" : "outline"
                          }
                          className="text-[11px]"
                        >
                          Event {participant.checkedInAt ? "✓" : "—"}
                        </Badge>

                        <Badge
                          variant={
                            participant.foodClaimedAt ? "default" : "outline"
                          }
                          className="text-[11px]"
                        >
                          Food {participant.foodClaimedAt ? "✓" : "—"}
                        </Badge>

                        <Badge
                          variant={
                            participant.goodiesClaimedAt ? "default" : "outline"
                          }
                          className="text-[11px]"
                        >
                          Goodies {participant.goodiesClaimedAt ? "✓" : "—"}
                        </Badge>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      {participant.rsvp ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2.5 text-xs"
                        >
                          <Link
                            href={`/ticket/${participant._id}`}
                            className="inline-flex items-center gap-1.5"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            <span>View QR</span>
                          </Link>
                        </Button>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-muted-foreground"
                        >
                          No RSVP
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </main>
  );
}
