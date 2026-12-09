"use client";

import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { QRCodeSVG } from "qrcode.react";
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
import { ArrowLeft, Building2, RefreshCw } from "lucide-react";

export function ParticipantQr({
  participantId,
}: {
  participantId: Id<"participants">;
}) {
  const participant = useQuery(api.participants.getParticipant, {
    id: participantId,
  });
  const generateQrToken = useMutation(api.participants.generateQrToken);

  if (participant === undefined) {
    return <p className="text-sm text-muted-foreground">Loading QR pass...</p>;
  }

  if (!participant) {
    return (
      <Card className="w-full max-w-sm text-center">
        <CardHeader>
          <CardTitle>Pass Not Found</CardTitle>
          <CardDescription>
            This participant record does not exist.
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-center">
          <Button variant="outline" size="sm">
            <Link href="/participants">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Participants
            </Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="text-center">
        <div className="mb-2 flex items-center justify-center gap-2">
          <Badge variant={participant.rsvp ? "default" : "outline"}>
            {participant.rsvp ? "Confirmed RSVP" : "No RSVP"}
          </Badge>
          {participant.hasAccessTo && (
            <Badge variant="secondary" className="capitalize">
              {participant.hasAccessTo}
            </Badge>
          )}
        </div>
        <CardTitle className="text-xl">{participant.name}</CardTitle>
        <CardDescription className="truncate">
          {participant.email}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col items-center gap-4">
        {participant.qrToken ? (
          <div className="rounded-xl border bg-white p-4 shadow-xs">
            <QRCodeSVG value={participant.qrToken} size={220} level="M" />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-6 text-center">
            <p className="text-xs text-muted-foreground">
              No QR token generated for this participant yet.
            </p>
            <Button
              size="sm"
              onClick={() => generateQrToken({ id: participant._id })}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Generate QR Token
            </Button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-muted-foreground">
          {participant.institute && (
            <span className="inline-flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" />
              {participant.institute}
            </span>
          )}
        </div>
      </CardContent>

      <CardFooter className="flex justify-between gap-2">
        <Button variant="ghost" size="sm">
          <Link href="/participants">
            <ArrowLeft className="mr-2 h-4 w-4" />
            All Participants
          </Link>
        </Button>

        {participant.qrToken && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => generateQrToken({ id: participant._id })}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Rotate QR
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
