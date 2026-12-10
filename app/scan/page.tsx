"use client";

import { useEffect, useRef, useState } from "react";
import type React from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import { Html5Qrcode } from "html5-qrcode";

import { Card, CardContent, CardFooter } from "@/components/ui/card";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Gift,
  Keyboard,
  Loader2,
  RotateCcw,
  ShieldAlert,
  TicketCheck,
  Utensils,
} from "lucide-react";

type Station = "event" | "food" | "goodies";

type ScanErrorCode =
  "NOT_FOUND" | "NO_RSVP" | "NO_ACCESS" | "NOT_CHECKED_IN" | "UNKNOWN";

type ScanResult = {
  type: "success" | "warning" | "error";
  message: string;
  code?: ScanErrorCode;
};

const KNOWN_ERROR_CODES: ScanErrorCode[] = [
  "NOT_FOUND",
  "NO_RSVP",
  "NO_ACCESS",
  "NOT_CHECKED_IN",
];

const ERROR_TITLES: Record<ScanErrorCode, string> = {
  NOT_FOUND: "Invalid Code",
  NO_RSVP: "RSVP Not Confirmed",
  NO_ACCESS: "Access Denied",
  NOT_CHECKED_IN: "Check-In Required",
  UNKNOWN: "Verification Failed",
};

// Turns anything thrown by the mutation into a clean, user-safe message.
function parseScanError(err: unknown): {
  code: ScanErrorCode;
  message: string;
} {
  if (err instanceof ConvexError) {
    const data = err.data as unknown;

    if (typeof data === "string") {
      return { code: "UNKNOWN", message: data };
    }

    if (data && typeof data === "object") {
      const { code, message } = data as { code?: string; message?: string };
      return {
        code: KNOWN_ERROR_CODES.includes(code as ScanErrorCode)
          ? (code as ScanErrorCode)
          : "UNKNOWN",
        message: message ?? "Verification failed.",
      };
    }
  }

  if (err instanceof Error && err.message.startsWith("Request timed out")) {
    return { code: "UNKNOWN", message: err.message };
  }

  // Raw Convex/network errors contain request IDs and stack text; hide them.
  return {
    code: "UNKNOWN",
    message: "Could not reach the server. Check your connection and try again.",
  };
}

const REQUEST_TIMEOUT_MS = 10000;

const STATIONS: {
  id: Station;
  step: string;
  label: string;
  description: string;
  icon: typeof TicketCheck;
}[] = [
  {
    id: "event",
    step: "1",
    label: "Event",
    description: "Initial registration check-in",
    icon: TicketCheck,
  },
  {
    id: "food",
    step: "2",
    label: "Food",
    description: "Meal & refreshment counter",
    icon: Utensils,
  },
  {
    id: "goodies",
    step: "3",
    label: "Goodies",
    description: "Swag & kit distribution",
    icon: Gift,
  },
];

export default function ScannerPage() {
  const [station, setStation] = useState<Station>("event");
  const [scannedToken, setScannedToken] = useState<string | null>(null);
  const [manualToken, setManualToken] = useState("");
  const [showManual, setShowManual] = useState(false);

  const [cameraActive, setCameraActive] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isProcessingRef = useRef(false);

  const markCheckpoint = useMutation(api.participants.markCheckpointByQr);

  const liveParticipant = useQuery(
    api.participants.getByQrToken,
    scannedToken ? { qrToken: scannedToken } : "skip",
  );

  const currentStation = STATIONS.find((s) => s.id === station)!;

  // Process QR Code - exactly one mutation per scan.
  // This function is the ONLY place that takes the processing lock.
  async function processScan(rawToken: string) {
    const token = rawToken.trim();

    if (!token || isProcessingRef.current || scanResult) {
      return;
    }

    // Lock immediately to prevent duplicate detections.
    isProcessingRef.current = true;

    setIsProcessing(true);
    setCameraActive(false);
    setScannedToken(token);
    setScanResult(null);

    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    try {
      const timeout = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error("Request timed out. Please try again.")),
          REQUEST_TIMEOUT_MS,
        );
      });

      const res = await Promise.race([
        markCheckpoint({ qrToken: token, station }),
        timeout,
      ]);

      setScanResult({
        type: res.status === "already_claimed" ? "warning" : "success",
        message: res.message,
      });

      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(res.status === "success" ? 120 : [80, 60, 80]);
      }
    } catch (err) {
      const { code, message } = parseScanError(err);

      setScanResult({ type: "error", code, message });

      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(200);
      }
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      isProcessingRef.current = false;
      setIsProcessing(false);
    }
  }

  // Camera Scanner
  useEffect(() => {
    if (!cameraActive) return;

    let cancelled = false;
    // Local flag: ignore extra frames that fire while the scanner is stopping.
    let handled = false;

    const scanner = new Html5Qrcode("qr-reader");
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 230, height: 230 },
          aspectRatio: 1,
        },
        async (decodedText) => {
          if (handled || isProcessingRef.current) return;
          handled = true;

          // Stop the camera first. processScan takes the lock itself.
          try {
            await scanner.stop();
          } catch {
            // Cleanup may already have stopped the scanner.
          }

          await processScan(decodedText);
        },
        () => {},
      )
      .catch((err) => {
        if (cancelled) return;

        setCameraError(
          err?.message ?? "Unable to access camera. Check browser permissions.",
        );

        setCameraActive(false);
      });

    return () => {
      cancelled = true;

      if (scanner.isScanning) {
        scanner.stop().catch(() => {});
      }

      scannerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraActive, station]);

  // Reset and prepare for the next attendee
  function handleResetScan() {
    if (isProcessingRef.current) return;

    setScannedToken(null);
    setScanResult(null);
    setManualToken("");
    setCameraError(null);

    setCameraActive(true);
  }

  // Change Station
  function handleStationChange(newStation: Station) {
    if (isProcessingRef.current) return;

    setStation(newStation);

    setScannedToken(null);
    setScanResult(null);
    setManualToken("");
    setCameraError(null);
    setCameraActive(true);
  }

  // Manual QR Submission
  async function handleManualSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!manualToken.trim() || isProcessingRef.current) {
      return;
    }

    await processScan(manualToken);
  }

  const dialogIcon =
    scanResult?.type === "success" ? (
      <CheckCircle2 className="h-7 w-7 text-emerald-600" />
    ) : scanResult?.type === "warning" ? (
      <AlertCircle className="h-7 w-7 text-amber-600" />
    ) : scanResult?.code === "NO_ACCESS" ? (
      <ShieldAlert className="h-7 w-7 text-destructive" />
    ) : scanResult?.code === "NOT_CHECKED_IN" ? (
      <AlertCircle className="h-7 w-7 text-amber-600" />
    ) : (
      <AlertCircle className="h-7 w-7 text-destructive" />
    );

  const dialogTitle = !scanResult
    ? ""
    : scanResult.type === "success"
      ? station === "event"
        ? "Check-In Successful"
        : "Marked as Claimed"
      : scanResult.type === "warning"
        ? station === "event"
          ? "Already Checked In"
          : "Already Claimed"
        : ERROR_TITLES[scanResult.code ?? "UNKNOWN"];

  const dialogTone =
    scanResult?.type === "success"
      ? "bg-emerald-500/10"
      : scanResult?.type === "warning" || scanResult?.code === "NOT_CHECKED_IN"
        ? "bg-amber-500/10"
        : "bg-destructive/10";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 py-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Check-In Scanner</h1>

          <p className="text-xs text-muted-foreground">
            AWS Community Day Dharan
          </p>
        </div>

        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label="Back to dashboard">
            <ArrowLeft />
          </Link>
        </Button>
      </div>

      {/* Station Selector */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted p-1">
          {STATIONS.map(({ id, step, label, icon: Icon }) => {
            const active = station === id;

            return (
              <button
                key={id}
                type="button"
                onClick={() => handleStationChange(id)}
                disabled={isProcessing}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold transition ${
                  active
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />

                <span>
                  {step}. {label}
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-center text-[11px] text-muted-foreground">
          Active Desk: <strong>{currentStation.label}</strong> —{" "}
          {currentStation.description}
        </p>
      </div>

      {/* Camera Viewfinder */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {cameraActive ? (
            <div className="relative bg-black">
              <div id="qr-reader" className="w-full" />

              <div className="pointer-events-none absolute inset-x-0 bottom-2 text-center">
                <span className="rounded-full bg-black/75 px-3 py-1 text-[11px] font-medium text-white">
                  Scan for <strong className="uppercase">{station}</strong>
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
              {isProcessing ? (
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              ) : (
                <CameraOff className="h-8 w-8 text-muted-foreground" />
              )}

              <p className="text-xs text-muted-foreground">
                {isProcessing
                  ? "Verifying attendee..."
                  : (cameraError ?? "Camera paused. Ready for next scan.")}
              </p>

              {!isProcessing && !scanResult && (
                <Button size="sm" onClick={() => setCameraActive(true)}>
                  <Camera className="mr-2 h-4 w-4" />
                  Start Camera
                </Button>
              )}
            </div>
          )}
        </CardContent>

        <CardFooter className="flex justify-between gap-2 border-t py-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isProcessing || !!scanResult}
            onClick={() => setCameraActive((prev) => !prev)}
          >
            {cameraActive ? (
              <>
                <CameraOff className="mr-1.5 h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Camera className="mr-1.5 h-3.5 w-3.5" />
                Resume
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowManual((prev) => !prev)}
            disabled={isProcessing || !!scanResult}
          >
            <Keyboard className="mr-1.5 h-3.5 w-3.5" />
            Ticket ID
          </Button>
        </CardFooter>
      </Card>

      {/* Manual Token Entry */}
      {showManual && (
        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <Input
            placeholder="Ticket ID, e.g. ACD-7K4M9Q"
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-11 font-mono text-base uppercase placeholder:normal-case"
            disabled={isProcessing || !!scanResult}
          />

          <Button
            type="submit"
            size="sm"
            disabled={!manualToken.trim() || isProcessing || !!scanResult}
          >
            {isProcessing ? "Checking..." : "Verify"}
          </Button>
        </form>
      )}

      {/* Processing Indicator */}
      {isProcessing && (
        <div className="flex items-center justify-center gap-2 rounded-lg border bg-muted/40 p-4">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <p className="text-sm font-medium">Verifying attendee...</p>
        </div>
      )}

      {/* Result Dialog */}
      <Dialog
        open={!!scanResult}
        onOpenChange={(open) => {
          if (!open && !isProcessingRef.current) {
            handleResetScan();
          }
        }}
      >
        <DialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-2xl p-5 sm:p-6">
          {scanResult && (
            <>
              <DialogHeader className="items-center text-center">
                <div
                  className={`mb-2 flex h-14 w-14 items-center justify-center rounded-full ${dialogTone}`}
                >
                  {dialogIcon}
                </div>

                <DialogTitle className="text-lg">{dialogTitle}</DialogTitle>

                <DialogDescription className="text-sm">
                  {scanResult.message}
                </DialogDescription>
              </DialogHeader>

              {/* Participant Details */}
              {liveParticipant ? (
                <div className="space-y-4">
                  <div className="rounded-xl border bg-muted/30 p-3">
                    <p className="font-semibold">{liveParticipant.name}</p>

                    <p className="mt-0.5 break-all text-xs text-muted-foreground">
                      {liveParticipant.email}
                    </p>

                    {liveParticipant.institute && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        <strong>Institute:</strong> {liveParticipant.institute}
                      </p>
                    )}
                  </div>

                  {/* Access */}
                  <div>
                    <p className="mb-2 text-xs font-semibold text-muted-foreground">
                      ACCESS
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {(["event", "food", "goodies"] as Station[]).map((s) => {
                        const allowed = (
                          liveParticipant.hasAccessTo ?? ["event"]
                        ).includes(s);

                        return (
                          <span
                            key={s}
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                              allowed
                                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700"
                                : "text-muted-foreground line-through"
                            }`}
                          >
                            {s}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Checkpoint Progress */}
                  <div>
                    <p className="mb-2 text-xs font-semibold text-muted-foreground">
                      CHECKPOINT PROGRESS
                    </p>

                    <div className="grid grid-cols-3 gap-2">
                      {[
                        {
                          label: "Event",
                          completed: !!liveParticipant.checkedInAt,
                        },
                        {
                          label: "Food",
                          completed: !!liveParticipant.foodClaimedAt,
                        },
                        {
                          label: "Goodies",
                          completed: !!liveParticipant.goodiesClaimedAt,
                        },
                      ].map((item, index) => (
                        <div
                          key={item.label}
                          className={`rounded-lg border p-2 text-center ${
                            item.completed
                              ? "border-emerald-500/40 bg-emerald-500/10"
                              : "bg-muted/30"
                          }`}
                        >
                          <p className="text-[11px] font-medium">
                            {index + 1}. {item.label}
                          </p>

                          <div className="mt-1 flex justify-center">
                            {item.completed ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                            ) : (
                              <span className="text-lg text-muted-foreground">
                                —
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : scannedToken ? (
                <p className="rounded-lg bg-muted p-3 text-center text-xs text-muted-foreground">
                  Participant details are unavailable. The QR code or ticket ID
                  may be invalid.
                </p>
              ) : null}

              <DialogFooter className="mt-2">
                <Button className="h-11 w-full" onClick={handleResetScan}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Scan Next Attendee
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
