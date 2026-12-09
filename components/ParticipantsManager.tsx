"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import {
  Building2,
  Check,
  Download,
  Gift,
  KeyRound,
  Minus,
  Pencil,
  QrCode,
  Search,
  TicketCheck,
  Users,
  Utensils,
  BadgeCheck,
} from "lucide-react";

type Participant = Doc<"participants">;
type Access = "event" | "food" | "goodies";
type Filter = "all" | "checked" | "pending" | "no-rsvp";

const ACCESS_OPTIONS: { id: Access; label: string }[] = [
  { id: "event", label: "Event" },
  { id: "food", label: "Food" },
  { id: "goodies", label: "Goodies" },
];

const pct = (n: number, d: number) => (d === 0 ? 0 : Math.round((n / d) * 100));

function csvEscape(value: string) {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function timeAgo(ts: number) {
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function Steps({ p }: { p: Participant }) {
  const steps = [
    { label: "Event", done: !!p.checkedInAt },
    { label: "Food", done: !!p.foodClaimedAt },
    { label: "Goodies", done: !!p.goodiesClaimedAt },
  ];

  return (
    <div className="flex flex-wrap gap-1.5">
      {steps.map((s) => (
        <Badge
          key={s.label}
          variant={s.done ? "default" : "outline"}
          className="gap-1 font-normal"
        >
          {s.done ? <Check className="size-3" /> : <Minus className="size-3" />}
          {s.label}
        </Badge>
      ))}
    </div>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Users;
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <Card className="gap-0 py-0">
      <CardContent className="flex flex-col gap-1 p-4">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-xs">{label}</span>
          <Icon className="size-4" />
        </div>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

export function ParticipantsManager() {
  const participants = useQuery(api.participants.listParticipants);
  const updateParticipant = useMutation(api.participants.updateParticipant);
  const deleteParticipant = useMutation(api.participants.deleteParticipant);
  const backfillTokens = useMutation(api.participants.backfillMissingQrTokens);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const [editing, setEditing] = useState<Participant | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    institute: "",
    rsvp: true,
    access: [] as Access[],
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const list = useMemo(() => participants ?? [], [participants]);

  // ---------- Insights ----------
  const insights = useMemo(() => {
    const total = list.length;
    const rsvp = list.filter((p) => p.rsvp).length;
    const checkedIn = list.filter((p) => p.checkedInAt).length;
    const food = list.filter((p) => p.foodClaimedAt).length;
    const goodies = list.filter((p) => p.goodiesClaimedAt).length;
    const complete = list.filter(
      (p) => p.checkedInAt && p.foodClaimedAt && p.goodiesClaimedAt,
    ).length;

    const awaitingCheckIn = list.filter((p) => p.rsvp && !p.checkedInAt).length;
    const foodPending = list.filter(
      (p) => p.checkedInAt && !p.foodClaimedAt,
    ).length;
    const goodiesPending = list.filter(
      (p) => p.checkedInAt && !p.goodiesClaimedAt,
    ).length;
    const noRsvp = total - rsvp;
    const missingQr = list.filter((p) => !p.qrToken || !p.ticketId).length;

    const byInstitute = new Map<string, number>();
    for (const p of list) {
      const key = p.institute?.trim() || "Not specified";
      byInstitute.set(key, (byInstitute.get(key) ?? 0) + 1);
    }
    const institutes = [...byInstitute.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const activity: { name: string; type: string; at: number }[] = [];
    for (const p of list) {
      if (p.checkedInAt)
        activity.push({ name: p.name, type: "Checked in", at: p.checkedInAt });
      if (p.foodClaimedAt)
        activity.push({
          name: p.name,
          type: "Claimed food",
          at: p.foodClaimedAt,
        });
      if (p.goodiesClaimedAt)
        activity.push({
          name: p.name,
          type: "Claimed goodies",
          at: p.goodiesClaimedAt,
        });
    }
    activity.sort((a, b) => b.at - a.at);

    return {
      total,
      rsvp,
      checkedIn,
      food,
      goodies,
      complete,
      awaitingCheckIn,
      foodPending,
      goodiesPending,
      noRsvp,
      missingQr,
      institutes,
      activity: activity.slice(0, 6),
    };
  }, [list]);

  const funnel = [
    {
      label: "RSVP confirmed",
      value: insights.rsvp,
      of: insights.total,
      ofLabel: "registered",
      icon: BadgeCheck,
    },
    {
      label: "Checked in",
      value: insights.checkedIn,
      of: insights.rsvp,
      ofLabel: "RSVPs",
      icon: TicketCheck,
    },
    {
      label: "Food claimed",
      value: insights.food,
      of: insights.checkedIn,
      ofLabel: "checked in",
      icon: Utensils,
    },
    {
      label: "Goodies claimed",
      value: insights.goodies,
      of: insights.checkedIn,
      ofLabel: "checked in",
      icon: Gift,
    },
  ];

  // ---------- Filtering ----------
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((p) => {
      if (filter === "checked" && !p.checkedInAt) return false;
      if (filter === "pending" && !(p.rsvp && !p.checkedInAt)) return false;
      if (filter === "no-rsvp" && p.rsvp) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        (p.ticketId ?? "").toLowerCase().includes(q) ||
        (p.institute ?? "").toLowerCase().includes(q)
      );
    });
  }, [list, search, filter]);

  // ---------- Edit ----------
  function openEdit(p: Participant) {
    setEditing(p);
    setForm({
      name: p.name,
      email: p.email,
      institute: p.institute ?? "",
      rsvp: p.rsvp,
      access: (p.hasAccessTo ?? ["event"]) as Access[],
    });
    setFormError(null);
    setConfirmDelete(false);
  }

  function closeEdit() {
    if (!saving) setEditing(null);
  }

  function toggleAccess(id: Access, checked: boolean) {
    setForm((f) => ({
      ...f,
      access: checked
        ? Array.from(new Set([...f.access, id]))
        : f.access.filter((a) => a !== id),
    }));
  }

  async function handleSave() {
    if (!editing) return;

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();

    if (!name) return setFormError("Name is required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return setFormError("Enter a valid email.");

    const taken = list.some(
      (p) => p._id !== editing._id && p.email.trim().toLowerCase() === email,
    );
    if (taken) return setFormError("Another participant uses this email.");

    setSaving(true);
    setFormError(null);

    try {
      await updateParticipant({
        id: editing._id,
        patch: {
          name,
          email,
          institute: form.institute.trim(),
          rsvp: form.rsvp,
          hasAccessTo: form.access,
        },
      });
      setEditing(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!editing) return;
    if (!confirmDelete) return setConfirmDelete(true);

    setSaving(true);
    try {
      await deleteParticipant({ id: editing._id });
      setEditing(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not delete.");
    } finally {
      setSaving(false);
    }
  }

  // ---------- email.csv (RSVP'd participants only) ----------
  function downloadEmailCsv() {
    const origin = window.location.origin;
    const rows = list.filter((p) => p.rsvp);

    const lines = [
      "name,email,ticket_url",
      ...rows.map((p) => {
        const url = `${origin}/download?email=${encodeURIComponent(p.email)}`;
        return [csvEscape(p.name), csvEscape(p.email), csvEscape(url)].join(
          ",",
        );
      }),
    ];

    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = "email.csv";
    a.click();
    URL.revokeObjectURL(href);
  }

  if (participants === undefined) {
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">
        Loading participants...
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Users} label="Registered" value={insights.total} />
        <Kpi
          icon={BadgeCheck}
          label="RSVP confirmed"
          value={insights.rsvp}
          hint={`${pct(insights.rsvp, insights.total)}% of registered`}
        />
        <Kpi
          icon={TicketCheck}
          label="Checked in"
          value={insights.checkedIn}
          hint={`${pct(insights.checkedIn, insights.rsvp)}% of RSVPs`}
        />
        <Kpi
          icon={Gift}
          label="Fully served"
          value={insights.complete}
          hint="Event + food + goodies"
        />
      </section>

      {/* Funnel */}
      <Card className="gap-4 py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-sm">Attendee funnel</CardTitle>
          <CardDescription className="text-xs">
            How people move through each desk.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 px-4">
          {funnel.map((f) => {
            const value = pct(f.value, f.of);
            return (
              <div key={f.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium">
                    <f.icon className="size-3.5 text-muted-foreground" />
                    {f.label}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {f.value} / {f.of} {f.ofLabel} · {value}%
                  </span>
                </div>
                <Progress value={value} className="h-2" />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Attention + Institutes */}
      <section className="grid gap-3 md:grid-cols-2">
        <Card className="gap-3 py-4">
          <CardHeader className="px-4">
            <CardTitle className="text-sm">Needs attention</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 px-4 text-sm">
            {[
              {
                label: "RSVP'd, not checked in",
                value: insights.awaitingCheckIn,
              },
              { label: "Checked in, no food yet", value: insights.foodPending },
              {
                label: "Checked in, no goodies yet",
                value: insights.goodiesPending,
              },
              { label: "No RSVP", value: insights.noRsvp },
              { label: "Missing QR / ticket ID", value: insights.missingQr },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between"
              >
                <span className="text-muted-foreground">{row.label}</span>
                <Badge variant={row.value > 0 ? "secondary" : "outline"}>
                  {row.value}
                </Badge>
              </div>
            ))}

            {insights.missingQr > 0 && (
              <Button
                size="sm"
                variant="secondary"
                className="mt-2 w-full"
                onClick={() => backfillTokens()}
              >
                <KeyRound />
                Generate missing QR / ticket IDs
              </Button>
            )}
          </CardContent>
        </Card>

        <Card className="gap-3 py-4">
          <CardHeader className="px-4">
            <CardTitle className="text-sm">Top institutes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 px-4">
            {insights.institutes.length === 0 ? (
              <p className="text-xs text-muted-foreground">No data yet.</p>
            ) : (
              insights.institutes.map(([name, count]) => (
                <div key={name} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate">{name}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {count}
                    </span>
                  </div>
                  <Progress
                    value={pct(count, insights.total)}
                    className="h-1.5"
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      {/* Recent activity */}
      <Card className="gap-3 py-4">
        <CardHeader className="px-4">
          <CardTitle className="text-sm">Recent activity</CardTitle>
        </CardHeader>
        <CardContent className="px-4">
          {insights.activity.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Scans will show up here live.
            </p>
          ) : (
            <ul className="divide-y">
              {insights.activity.map((a, i) => (
                <li
                  key={`${a.name}-${a.type}-${i}`}
                  className="flex items-center justify-between gap-2 py-2 text-sm"
                >
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{a.name}</span>
                    <span className="text-muted-foreground"> · {a.type}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {timeAgo(a.at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Toolbar */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, ticket ID"
              className="h-10 pl-9 text-base md:text-sm"
            />
          </div>

          <Button
            variant="outline"
            className="h-10 px-3"
            onClick={downloadEmailCsv}
            disabled={insights.rsvp === 0}
            aria-label="Download email.csv"
          >
            <Download />
            <span className="hidden sm:inline">email.csv</span>
          </Button>
        </div>

        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="all" className="text-xs">
              All
            </TabsTrigger>
            <TabsTrigger value="checked" className="text-xs">
              In
            </TabsTrigger>
            <TabsTrigger value="pending" className="text-xs">
              Pending
            </TabsTrigger>
            <TabsTrigger value="no-rsvp" className="text-xs">
              No RSVP
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <p className="text-xs text-muted-foreground">
          Showing {filtered.length} of {insights.total}
        </p>
      </section>

      {/* List */}
      {filtered.length === 0 ? (
        <p className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
          {insights.total === 0
            ? "No participants yet. Import a CSV to get started."
            : "No participants match."}
        </p>
      ) : (
        <>
          {/* Mobile: cards */}
          <div className="grid gap-3 md:hidden">
            {filtered.map((p) => (
              <Card key={p._id} className="gap-3 py-4">
                <CardContent className="space-y-3 px-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{p.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {p.email}
                      </p>
                      {p.ticketId && (
                        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                          {p.ticketId}
                        </p>
                      )}
                    </div>
                    <Badge variant={p.rsvp ? "default" : "outline"}>
                      {p.rsvp ? "RSVP" : "No RSVP"}
                    </Badge>
                  </div>

                  {p.institute && (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Building2 className="size-3.5 shrink-0" />
                      <span className="truncate">{p.institute}</span>
                    </p>
                  )}

                  <Steps p={p} />

                  <div className="grid grid-cols-2 gap-2">
                    {p.rsvp ? (
                      <Button variant="outline" size="sm">
                        <Link href={`/ticket/${p._id}`}>
                          <QrCode />
                          QR pass
                        </Link>
                      </Button>
                    ) : (
                      <Button variant="outline" size="sm" disabled>
                        <QrCode />
                        QR pass
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEdit(p)}
                    >
                      <Pencil />
                      Edit
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop: table */}
          <div className="hidden rounded-lg border md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Institute</TableHead>
                  <TableHead>RSVP</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((p) => (
                  <TableRow key={p._id}>
                    <TableCell className="max-w-[240px]">
                      <p className="truncate font-medium">{p.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {p.email}
                      </p>
                      {p.ticketId && (
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {p.ticketId}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {p.institute || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={p.rsvp ? "default" : "outline"}>
                        {p.rsvp ? "Yes" : "No"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Steps p={p} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {p.rsvp && (
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="View QR pass"
                          >
                            <Link href={`/ticket/${p._id}`}>
                              <QrCode />
                            </Link>
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Edit participant"
                          onClick={() => openEdit(p)}
                        >
                          <Pencil />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(open) => !open && closeEdit()}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit participant</DialogTitle>
            <DialogDescription>
              Changes are saved to Convex immediately.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
                className="h-10 text-base md:text-sm"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-email">Email</Label>
              <Input
                id="edit-email"
                type="email"
                className="h-10 text-base md:text-sm"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-institute">Institute</Label>
              <Input
                id="edit-institute"
                className="h-10 text-base md:text-sm"
                value={form.institute}
                onChange={(e) =>
                  setForm({ ...form, institute: e.target.value })
                }
              />
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="edit-rsvp"
                checked={form.rsvp}
                onCheckedChange={(c) => setForm({ ...form, rsvp: c === true })}
              />
              <Label htmlFor="edit-rsvp">RSVP confirmed</Label>
            </div>

            <div className="space-y-2">
              <Label>Access</Label>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {ACCESS_OPTIONS.map((opt) => (
                  <div key={opt.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`access-${opt.id}`}
                      checked={form.access.includes(opt.id)}
                      onCheckedChange={(c) => toggleAccess(opt.id, c === true)}
                    />
                    <Label htmlFor={`access-${opt.id}`}>{opt.label}</Label>
                  </div>
                ))}
              </div>
            </div>

            {formError && (
              <p className="text-xs text-destructive">{formError}</p>
            )}
          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              className="w-full text-destructive hover:text-destructive sm:w-auto"
              onClick={handleDelete}
              disabled={saving}
            >
              {confirmDelete ? "Confirm delete" : "Delete"}
            </Button>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1 sm:flex-none"
                onClick={closeEdit}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="flex-1 sm:flex-none"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
