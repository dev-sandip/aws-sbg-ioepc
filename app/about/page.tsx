// Place at: app/about/page.tsx

import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  ArrowLeft,
  ArrowUpRight,
  GitBranchPlus,
  Globe,
  Heart,
  QrCode,
  TicketCheck,
  Upload,
} from "lucide-react";

const FEATURES = [
  {
    icon: QrCode,
    title: "QR and ticket ID check-in",
    text: "Scan a pass or type a short ticket ID at the Event, Food and Goodies desks.",
  },
  {
    icon: Upload,
    title: "Bulk import",
    text: "Upload a CSV of participants, preview it, and import in one go.",
  },
  {
    icon: TicketCheck,
    title: "Downloadable tickets",
    text: "Attendees look up their pass by email and save it as an image.",
  },
];

const LINKS = [
  {
    icon: Globe,
    label: "Dwaar Tech",
    sub: "dwaar.tech",
    href: "https://www.dwaar.tech/",
  },
  {
    icon: Globe,
    label: "Sandip Sapkota",
    sub: "thesandip.dev",
    href: "https://thesandip.dev",
  },
  {
    icon: GitBranchPlus,
    label: "GitHub",
    sub: "@dev-sandip",
    href: "https://github.com/dev-sandip",
  },
];

export default function AboutPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4">
      {/* Top bar */}
      <header className="flex items-center gap-2">
        <Button variant="ghost" size="icon">
          <Link href="/" aria-label="Back to dashboard">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-base font-semibold tracking-tight">About</h1>
      </header>

      {/* Intro */}
      <section className="space-y-2 px-1 pt-2">
        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
          AWS Community Day Dharan
        </p>
        <h2 className="text-2xl font-bold tracking-tight">
          Check-in, made simple.
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The event desk tool that keeps registration, food and swag moving
          quickly, from any phone.
        </p>
      </section>

      {/* Features */}
      <Card className="gap-0 py-0">
        <CardContent className="divide-y p-0">
          {FEATURES.map((f) => (
            <div key={f.title} className="flex gap-3 p-4">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                <f.icon className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium">{f.title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {f.text}
                </p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Credits */}
      <Card className="gap-3 py-5">
        <CardHeader className="px-5">
          <CardTitle className="flex items-center gap-1.5 text-sm">
            Proudly developed by
            <Heart className="size-3.5 fill-current text-red-500" />
          </CardTitle>
          <CardDescription className="text-xs">
            <span className="font-medium text-foreground">Dwaar Tech</span> and{" "}
            <span className="font-medium text-foreground">Sandip Sapkota</span>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-2 px-5">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-lg border px-3 py-3 transition-colors hover:bg-muted/50 active:bg-muted"
            >
              <span className="flex min-w-0 items-center gap-3">
                <l.icon className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{l.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {l.sub}
                  </span>
                </span>
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
            </a>
          ))}
        </CardContent>
      </Card>

      <p className="mt-auto pt-2 text-center text-[11px] text-muted-foreground">
        © {new Date().getFullYear()} Dwaar Tech & Sandip Sapkota. All rights
        reserved.
      </p>
    </main>
  );
}
