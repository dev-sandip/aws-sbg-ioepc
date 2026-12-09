"use client";

import { useMemo, useRef, useState } from "react";
import type React from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from "lucide-react";

type RowStatus = "valid" | "invalid" | "duplicate_in_file" | "exists";

type PreviewRow = {
  line: number;
  name: string;
  email: string;
  institute?: string;
  rsvp: boolean;
  rsvpedOn?: string;
  status: RowStatus;
  error?: string;
};

const CHUNK_SIZE = 50;

const HEADER_ALIASES: Record<string, string[]> = {
  name: ["name", "fullname", "participantname", "participant"],
  email: ["email", "emailaddress", "mail"],
  institute: [
    "institute",
    "institution",
    "college",
    "university",
    "organization",
    "organisation",
    "company",
  ],
  rsvp: ["rsvp", "rsvpstatus", "confirmed"],
  rsvpedOn: ["rsvpedon", "rsvpdate", "rsvpedat"],
};

const SAMPLE_CSV =
  "name,email,institute,rsvp,rsvpedOn,comp\n" +
  "Jane Doe,jane@example.com,Dharan College,yes,2026-11-20,yes\n" +
  "John Smith,john@example.com,Koshi University,yes,2026-11-21,yes\n";

// Minimal RFC 4180 style CSV parser (handles quotes, escaped quotes, CRLF)
function parseCsv(input: string): string[][] {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];

    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      rows.push(row);
      row = [];
    } else {
      field += c;
    }
  }

  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

function normalizeHeader(h: string) {
  return h.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parseBool(value: string | undefined, fallback: boolean) {
  if (value === undefined || value.trim() === "") return fallback;
  return ["true", "yes", "y", "1", "confirmed"].includes(
    value.trim().toLowerCase(),
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildPreview(text: string, existingEmails: Set<string>) {
  const table = parseCsv(text);
  if (table.length < 2) {
    return { rows: [] as PreviewRow[], error: "The file has no data rows." };
  }

  const headers = table[0].map(normalizeHeader);
  const indexOf = (key: keyof typeof HEADER_ALIASES) =>
    headers.findIndex((h) => HEADER_ALIASES[key].includes(h));

  const nameIdx = indexOf("name");
  const emailIdx = indexOf("email");

  if (nameIdx === -1 || emailIdx === -1) {
    return {
      rows: [] as PreviewRow[],
      error: 'The CSV must have "name" and "email" columns.',
    };
  }

  const instituteIdx = indexOf("institute");
  const rsvpIdx = indexOf("rsvp");
  const rsvpedOnIdx = indexOf("rsvpedOn");

  const seen = new Set<string>();
  const rows: PreviewRow[] = [];

  for (let i = 1; i < table.length; i++) {
    const cells = table[i];
    const name = (cells[nameIdx] ?? "").trim();
    const email = (cells[emailIdx] ?? "").trim().toLowerCase();
    const institute =
      instituteIdx >= 0 ? (cells[instituteIdx] ?? "").trim() : "";
    const rsvpedOn = rsvpedOnIdx >= 0 ? (cells[rsvpedOnIdx] ?? "").trim() : "";

    // RSVP defaults to true when the column is missing or empty,
    // because the scanner rejects participants without a confirmed RSVP.
    const rsvp = parseBool(rsvpIdx >= 0 ? cells[rsvpIdx] : undefined, true);

    let status: RowStatus = "valid";
    let error: string | undefined;

    if (!name) {
      status = "invalid";
      error = "Missing name";
    } else if (!EMAIL_RE.test(email)) {
      status = "invalid";
      error = "Invalid email";
    } else if (seen.has(email)) {
      status = "duplicate_in_file";
      error = "Duplicate email in file";
    } else if (existingEmails.has(email)) {
      status = "exists";
      error = "Already registered";
    }

    if (email) seen.add(email);

    rows.push({
      line: i + 1,
      name,
      email,
      institute: institute || undefined,
      rsvp,
      rsvpedOn: rsvpedOn || undefined,
      status,
      error,
    });
  }

  return { rows, error: null as string | null };
}

const STATUS_STYLES: Record<RowStatus, string> = {
  valid: "bg-emerald-500/10 text-emerald-700",
  invalid: "bg-destructive/10 text-destructive",
  duplicate_in_file: "bg-amber-500/10 text-amber-700",
  exists: "bg-amber-500/10 text-amber-700",
};

const STATUS_LABELS: Record<RowStatus, string> = {
  valid: "Ready",
  invalid: "Invalid",
  duplicate_in_file: "Duplicate",
  exists: "Exists",
};

export default function UploadParticipantsPage() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [csvText, setCsvText] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    inserted: number;
    skipped: number;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  const bulkAdd = useMutation(api.participants.bulkAddParticipants);
  const existing = useQuery(api.participants.listParticipants);

  const existingEmails = useMemo(
    () => new Set((existing ?? []).map((p) => p.email.trim().toLowerCase())),
    [existing],
  );

  const preview = useMemo(() => {
    if (csvText === null) return null;
    return buildPreview(csvText, existingEmails);
  }, [csvText, existingEmails]);

  const rows = preview?.rows ?? [];
  const validRows = rows.filter((r) => r.status === "valid");
  const invalidCount = rows.filter((r) => r.status === "invalid").length;
  const skippedCount = rows.length - validRows.length - invalidCount;

  async function handleFile(file: File | undefined | null) {
    if (!file) return;

    setResult(null);
    setUploadError(null);
    setParseError(null);
    setProgress(0);

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setParseError("Please choose a .csv file.");
      return;
    }

    try {
      const text = await file.text();
      setFileName(file.name);
      setCsvText(text);
    } catch {
      setParseError("Could not read the file.");
    }
  }

  function handleClear() {
    if (isUploading) return;
    setFileName(null);
    setCsvText(null);
    setParseError(null);
    setUploadError(null);
    setResult(null);
    setProgress(0);
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files?.[0]);
  }

  function downloadTemplate() {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "participants-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleUpload() {
    if (isUploading || validRows.length === 0) return;

    setIsUploading(true);
    setUploadError(null);
    setResult(null);
    setProgress(0);

    let inserted = 0;
    let skipped = 0;

    try {
      for (let i = 0; i < validRows.length; i += CHUNK_SIZE) {
        const chunk = validRows.slice(i, i + CHUNK_SIZE).map((r) => ({
          name: r.name,
          email: r.email,
          institute: r.institute,
          rsvp: r.rsvp,
          rsvpedOn: r.rsvpedOn,
        }));

        const res = await bulkAdd({ participants: chunk });
        inserted += res.inserted;
        skipped += res.skipped;

        setProgress(Math.min(i + CHUNK_SIZE, validRows.length));
      }

      setResult({ inserted, skipped });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Upload failed. Please try again.",
      );
      // Show what was saved before the failure
      if (inserted > 0 || skipped > 0) setResult({ inserted, skipped });
    } finally {
      setIsUploading(false);
    }
  }

  const percent =
    validRows.length > 0 ? Math.round((progress / validRows.length) * 100) : 0;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-4 px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold tracking-tight">
            Bulk Upload Participants
          </h1>
          <p className="text-xs text-muted-foreground">
            Upload a CSV, preview it, then import. Everyone gets Event, Food and
            Goodies access.
          </p>
        </div>

        <Button variant="outline" size="sm">
          <Link href="/participants">Participants</Link>
        </Button>
      </div>

      {/* Dropzone */}
      {csvText === null && (
        <Card>
          <CardContent className="p-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center transition ${
                dragging ? "border-primary bg-primary/5" : "border-muted"
              }`}
            >
              <FileSpreadsheet className="h-9 w-9 text-muted-foreground" />

              <div>
                <p className="text-sm font-medium">
                  Drag and drop your CSV here
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Required columns: <strong>name</strong>,{" "}
                  <strong>email</strong>. Optional: institute, rsvp, rsvpedOn.
                </p>
              </div>

              <div className="flex gap-2">
                <Button size="sm" onClick={() => inputRef.current?.click()}>
                  <Upload className="mr-2 h-4 w-4" />
                  Choose CSV
                </Button>

                <Button size="sm" variant="outline" onClick={downloadTemplate}>
                  <Download className="mr-2 h-4 w-4" />
                  Template
                </Button>
              </div>

              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />
            </div>

            {parseError && (
              <p className="mt-3 flex items-center gap-2 text-xs text-destructive">
                <AlertCircle className="h-4 w-4" />
                {parseError}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Preview */}
      {csvText !== null && preview && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <FileSpreadsheet className="h-4 w-4" />
              <span className="break-all">{fileName}</span>
            </CardTitle>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleClear}
              disabled={isUploading}
            >
              <X className="mr-1.5 h-3.5 w-3.5" />
              Remove
            </Button>
          </CardHeader>

          <CardContent className="space-y-4">
            {preview.error ? (
              <p className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" />
                {preview.error}
              </p>
            ) : (
              <>
                {/* Summary */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { label: "Rows", value: rows.length },
                    { label: "Ready", value: validRows.length },
                    { label: "Skipped", value: skippedCount },
                    { label: "Invalid", value: invalidCount },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="rounded-lg border bg-muted/30 p-3 text-center"
                    >
                      <p className="text-lg font-bold">{s.value}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {s.label}
                      </p>
                    </div>
                  ))}
                </div>

                {existing === undefined && (
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Checking for existing participants...
                  </p>
                )}

                {/* Table */}
                <div className="max-h-105 overflow-auto rounded-lg border">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-muted">
                      <tr>
                        <th className="px-3 py-2 font-semibold">#</th>
                        <th className="px-3 py-2 font-semibold">Name</th>
                        <th className="px-3 py-2 font-semibold">Email</th>
                        <th className="px-3 py-2 font-semibold">Institute</th>
                        <th className="px-3 py-2 font-semibold">RSVP</th>
                        <th className="px-3 py-2 font-semibold">Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {rows.map((r) => (
                        <tr
                          key={r.line}
                          className={`border-t ${
                            r.status === "valid" ? "" : "bg-muted/30"
                          }`}
                        >
                          <td className="px-3 py-2 text-muted-foreground">
                            {r.line}
                          </td>
                          <td className="px-3 py-2">{r.name || "—"}</td>
                          <td className="break-all px-3 py-2">
                            {r.email || "—"}
                          </td>
                          <td className="px-3 py-2">{r.institute ?? "—"}</td>
                          <td className="px-3 py-2">{r.rsvp ? "Yes" : "No"}</td>
                          <td className="px-3 py-2">
                            <span
                              title={r.error}
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLES[r.status]}`}
                            >
                              {STATUS_LABELS[r.status]}
                              {r.error && r.status !== "valid"
                                ? ` · ${r.error}`
                                : ""}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Progress */}
                {isUploading && (
                  <div className="space-y-1.5">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <p className="text-center text-xs text-muted-foreground">
                      Uploading {progress} / {validRows.length}
                    </p>
                  </div>
                )}

                {/* Result */}
                {result && !uploadError && (
                  <p className="flex items-center gap-2 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Imported {result.inserted} participant
                    {result.inserted === 1 ? "" : "s"}
                    {result.skipped > 0
                      ? `, ${result.skipped} skipped as already existing`
                      : ""}
                    .
                  </p>
                )}

                {uploadError && (
                  <p className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      {uploadError}
                      {result
                        ? ` (${result.inserted} were imported before the error.)`
                        : ""}
                    </span>
                  </p>
                )}
              </>
            )}
          </CardContent>

          {!preview.error && (
            <CardFooter className="flex justify-between gap-2 border-t py-3">
              <p className="text-xs text-muted-foreground">
                Invalid and duplicate rows are skipped automatically.
              </p>

              {result && !uploadError ? (
                <Button size="sm" onClick={handleClear}>
                  Upload another file
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={handleUpload}
                  disabled={
                    isUploading ||
                    validRows.length === 0 ||
                    existing === undefined
                  }
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Upload {validRows.length} participant
                      {validRows.length === 1 ? "" : "s"}
                    </>
                  )}
                </Button>
              )}
            </CardFooter>
          )}
        </Card>
      )}
    </main>
  );
}
