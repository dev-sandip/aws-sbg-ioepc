"use client";

import { useEffect, useRef, useState } from "react";
import type React from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Html5Qrcode } from "html5-qrcode";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Gift,
  Keyboard,
  RotateCcw,
  TicketCheck,
  Utensils,
} from "lucide-react";

type Station = "event" | "food" | "goodies";

type ScanResult = {
  type: "success" | "warning" | "error";
  message: string;
};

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

  // Process QR Code
  async function processScan(rawToken: string) {
    const token = rawToken.trim();

    if (!token) {
      isProcessingRef.current = false;
      setIsProcessing(false);
      return;
    }

    setScannedToken(token);
    setScanResult(null);

    try {
      const res = await markCheckpoint({
        qrToken: token,
        station,
      });

      if (res.status === "already_claimed") {
        setScanResult({
          type: "warning",
          message: res.message,
        });
      } else {
        setScanResult({
          type: "success",
          message: res.message,
        });
      }

      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(res.status === "success" ? 120 : [80, 60, 80]);
      }
    } catch (err) {
      setScanResult({
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to verify QR code.",
      });
    } finally {
      isProcessingRef.current = false;
      setIsProcessing(false);
    }
  }

  // Camera Scanner

  useEffect(() => {
    if (!cameraActive) return;

    let cancelled = false;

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
          if (isProcessingRef.current) return;

          isProcessingRef.current = true;
          setIsProcessing(true);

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

  // Reset Scanner
  function handleResetScan() {
    if (isProcessingRef.current) return;

    setScannedToken(null);
    setScanResult(null);
    setManualToken("");
  }

  // Change Station
  function handleStationChange(newStation: Station) {
    if (isProcessing) return;

    setStation(newStation);
    handleResetScan();
  }

  // Manual QR Submission
  async function handleManualSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!manualToken.trim() || isProcessingRef.current) {
      return;
    }

    isProcessingRef.current = true;
    setIsProcessing(true);

    await processScan(manualToken);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 px-4 py-5">
      {/* Top Bar */}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold tracking-tight">Check-In Scanner</h1>

          <p className="text-xs text-muted-foreground">
            AWS Community Day Dharan
          </p>
        </div>

        <Button variant="outline" size="sm">
          <Link href="/participants">Participants</Link>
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
              <CameraOff className="h-8 w-8 text-muted-foreground" />

              <p className="text-xs text-muted-foreground">
                {cameraError ?? "Camera is paused."}
              </p>

              <Button size="sm" onClick={() => setCameraActive(true)}>
                <Camera className="mr-2 h-4 w-4" />
                Start Camera
              </Button>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex justify-between gap-2 border-t py-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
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
          >
            <Keyboard className="mr-1.5 h-3.5 w-3.5" />
            Manual Code
          </Button>
        </CardFooter>
      </Card>

      {/* Manual Token Entry */}

      {showManual && (
        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <Input
            placeholder="Paste QR token..."
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            className="text-sm"
            disabled={isProcessing}
          />

          <Button
            type="submit"
            size="sm"
            disabled={!manualToken.trim() || isProcessing}
          >
            {isProcessing ? "Checking..." : "Verify"}
          </Button>
        </form>
      )}

      {/* Scan Result */}

      {scanResult && (
        <Card
          className={
            scanResult.type === "success"
              ? "border-emerald-500/60 bg-emerald-50/50 dark:bg-emerald-950/20"
              : scanResult.type === "warning"
                ? "border-amber-500/60 bg-amber-50/50 dark:bg-amber-950/20"
                : "border-destructive/60 bg-destructive/10"
          }
        >
          <CardHeader className="pb-2">
            <div className="flex items-start gap-2.5">
              {scanResult.type === "success" ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    scanResult.type === "warning"
                      ? "text-amber-600"
                      : "text-destructive"
                  }`}
                />
              )}

              <div className="min-w-0 flex-1">
                <CardTitle className="text-sm">{scanResult.message}</CardTitle>

                {liveParticipant && (
                  <CardDescription className="mt-0.5 truncate text-xs">
                    {liveParticipant.name} • {liveParticipant.email}
                  </CardDescription>
                )}
              </div>
            </div>
          </CardHeader>

          {/* Participant Details */}

          {liveParticipant && (
            <CardContent className="space-y-3 pb-3">
              {liveParticipant.institute && (
                <div className="space-y-1 text-xs text-muted-foreground">
                  <p>
                    <strong>Institute:</strong> {liveParticipant.institute}
                  </p>
                </div>
              )}

              {/* Three-Stage Progress */}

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
                    className={`rounded-md border px-2 py-2 text-center text-xs font-medium ${
                      item.completed
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "text-muted-foreground"
                    }`}
                  >
                    <div>
                      {index + 1}. {item.label}
                    </div>

                    <div className="mt-1">
                      {item.completed ? (
                        <CheckCircle2 className="mx-auto h-4 w-4" />
                      ) : (
                        "—"
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          )}

          <CardFooter className="pt-0">
            <Button
              className="w-full"
              onClick={handleResetScan}
              variant="outline"
              disabled={isProcessing}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Scan Next Attendee
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Initial Scanner Message */}

      {!scanResult && (
        <div className="py-4 text-center">
          <p className="text-xs text-muted-foreground">
            {isProcessing
              ? "Verifying attendee..."
              : "Point camera at attendee's QR code"}
          </p>
        </div>
      )}
    </main>
  );
}
