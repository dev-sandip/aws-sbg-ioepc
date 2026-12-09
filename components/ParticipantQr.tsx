"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { QRCodeSVG } from "qrcode.react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  ArrowLeft,
  Building2,
  Check,
  Copy,
  Gift,
  Link2,
  Mail,
  RefreshCw,
  TicketCheck,
  Utensils,
} from "lucide-react";

function formatTime(ts?: number) {
  if (!ts) return null;
  return new Date(ts).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export function ParticipantQr({
  participantId,
}: {
  participantId: Id<"participants">;
}) {
  const participant = useQuery(api.participants.getParticipant, {
    id: participantId,
  });
  const generateQrToken = useMutation(api.participants.generateQrToken);

  const [copied, setCopied] = useState<"token" | "id" | "link" | null>(null);
  const [rotateOpen, setRotateOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function copy(text: string, kind: "token" | "id" | "link") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      // Clipboard may be blocked; ignore silently
    }
  }

  async function handleGenerate() {
    if (!participant) return;
    setBusy(true);
    try {
      await generateQrToken({ id: participant._id });
      setRotateOpen(false);
    } finally {
      setBusy(false);
    }
  }

  if (participant === undefined) {
    return (
      <div className="flex flex-1 items-center justify-center py-20">
        <p className="text-sm text-muted-foreground">Loading QR pass...</p>
      </div>
    );
  }

  if (!participant) {
    return (
      <Card className="w-full text-center">
        <CardHeader>
          <CardTitle>Pass not found</CardTitle>
          <CardDescription>
            This participant record does not exist.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline">
            <Link href="/participants">
              <ArrowLeft />
              Back to participants
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const access = participant.hasAccessTo ?? ["event"];
  const publicLink =
    typeof window !== "undefined"
      ? `${window.location.origin}/download?email=${encodeURIComponent(participant.email)}`
      : "";

  const steps = [
    {
      label: "Event check-in",
      icon: TicketCheck,
      at: participant.checkedInAt,
    },
    { label: "Food", icon: Utensils, at: participant.foodClaimedAt },
    { label: "Goodies", icon: Gift, at: participant.goodiesClaimedAt },
  ];

  return (
    <div className="w-full space-y-4">
      {/* Top bar */}
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon">
          <Link href="/participants" aria-label="Back to participants">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-base font-semibold tracking-tight">QR pass</h1>
      </div>

      {/* Profile */}
      <Card className="gap-4 py-5">
        <CardContent className="space-y-4 px-5">
          <div className="flex items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">
              {initials(participant.name)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold leading-tight">
                {participant.name}
              </p>
              <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                <Mail className="size-3.5 shrink-0" />
                <span className="truncate">{participant.email}</span>
              </p>
            </div>
          </div>

          {participant.institute && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Building2 className="size-3.5 shrink-0" />
              {participant.institute}
            </p>
          )}

          <div className="flex flex-wrap gap-1.5">
            <Badge variant={participant.rsvp ? "default" : "outline"}>
              {participant.rsvp ? "RSVP confirmed" : "No RSVP"}
            </Badge>
            {access.map((a) => (
              <Badge key={a} variant="secondary" className="capitalize">
                {a}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* QR */}
      <Card className="gap-4 py-5">
        <CardContent className="flex flex-col items-center gap-4 px-5">
          {participant.qrToken ? (
            <>
              <div className="w-full max-w-[260px] rounded-2xl border bg-white p-4 shadow-xs">
                <QRCodeSVG
                  value={participant.qrToken}
                  size={240}
                  level="M"
                  className="h-auto w-full"
                />
              </div>

              {participant.ticketId && (
                <div className="flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                      Ticket ID
                    </p>
                    <p className="font-mono text-lg font-semibold tracking-wider">
                      {participant.ticketId}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="shrink-0"
                    onClick={() => copy(participant.ticketId!, "id")}
                  >
                    {copied === "id" ? <Check /> : <Copy />}
                    {copied === "id" ? "Copied" : "Copy"}
                  </Button>
                </div>
              )}

              <div className="flex w-full items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2">
                <code className="truncate font-mono text-xs text-muted-foreground">
                  {participant.qrToken}
                </code>
                <Button
                  size="sm"
                  variant="ghost"
                  className="shrink-0"
                  onClick={() => copy(participant.qrToken!, "token")}
                >
                  {copied === "token" ? <Check /> : <Copy />}
                  {copied === "token" ? "Copied" : "Copy"}
                </Button>
              </div>
            </>
          ) : (
            <div className="flex w-full flex-col items-center gap-3 rounded-xl border border-dashed p-6 text-center">
              <p className="text-xs text-muted-foreground">
                No QR token generated for this participant yet.
              </p>
              <Button onClick={handleGenerate} disabled={busy}>
                <RefreshCw />
                Generate QR token
              </Button>
            </div>
          )}

          <div className="grid w-full grid-cols-2 gap-2">
            <Button
              variant="outline"
              onClick={() => copy(publicLink, "link")}
              disabled={!participant.rsvp}
            >
              {copied === "link" ? <Check /> : <Link2 />}
              {copied === "link" ? "Copied" : "Ticket link"}
            </Button>

            <Button
              variant="outline"
              onClick={() => setRotateOpen(true)}
              disabled={!participant.qrToken}
            >
              <RefreshCw />
              Rotate QR
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Checkpoints */}
      <Card className="gap-3 py-5">
        <CardHeader className="px-5">
          <CardTitle className="text-sm">Checkpoint progress</CardTitle>
          <CardDescription className="text-xs">
            Updates live as this person is scanned.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-5">
          <ol className="space-y-3">
            {steps.map((s) => (
              <li key={s.label} className="flex items-center gap-3">
                <div
                  className={`flex size-9 shrink-0 items-center justify-center rounded-full border ${
                    s.at
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600"
                      : "text-muted-foreground"
                  }`}
                >
                  {s.at ? (
                    <Check className="size-4" />
                  ) : (
                    <s.icon className="size-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{s.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatTime(s.at) ?? "Pending"}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {/* Details */}
      <Card className="gap-3 py-5">
        <CardHeader className="px-5">
          <CardTitle className="text-sm">Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 px-5 text-sm">
          {[
            ["Status", participant.currentStatus ?? "—"],
            ["RSVP date", participant.rsvpedOn ?? "—"],
            ["Ticket ID", participant.ticketId ?? "—"],
            ["Access", access.join(", ")],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <span className="text-muted-foreground">{k}</span>
              <span className="text-right font-medium capitalize">{v}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Rotate confirmation */}
      <Dialog open={rotateOpen} onOpenChange={setRotateOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-sm">
          <DialogHeader>
            <DialogTitle>Rotate QR code?</DialogTitle>
            <DialogDescription>
              A new QR code and ticket ID are generated, and the old ones stop
              working right away. Anyone who saved the old ticket will need to
              download it again.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => setRotateOpen(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              className="w-full sm:w-auto"
              onClick={handleGenerate}
              disabled={busy}
            >
              {busy ? "Rotating..." : "Rotate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
