"use client";

// Place at: components/Dashboard.tsx  (app/page.tsx stays as it is)

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthActions } from "@convex-dev/auth/react";
import { Preloaded, usePreloadedQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

import { Button } from "@/components/ui/button";
import { ParticipantsManager } from "@/components/ParticipantsManager";

import {
  Cloud,
  Info,
  LayoutDashboard,
  LogOut,
  ScanLine,
  Upload,
} from "lucide-react";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/scan", label: "Scanner", icon: ScanLine },
  { href: "/participants/upload", label: "Import", icon: Upload },
  { href: "/about", label: "About", icon: Info },
];

export function Dashboard({
  preloaded,
}: {
  preloaded: Preloaded<typeof api.currentUser.loggedInUser>;
}) {
  const user = usePreloadedQuery(preloaded);
  const { signOut } = useAuthActions();
  const router = useRouter();
  const pathname = usePathname();

  const username = user?.username ?? "…";

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  async function handleSignOut() {
    await signOut();
    router.push("/signin");
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b bg-background/80 backdrop-blur">
        {/* Mobile: flex row. Desktop: 3 columns so the nav is truly centered. */}
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-2.5 md:grid md:grid-cols-[1fr_auto_1fr] md:py-3">
          {/* Brand */}
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#232F3E] to-[#131A22]">
              <Cloud className="size-[18px] text-[#FF9900]" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold">
                AWS Community Day
              </span>
              <span className="block truncate text-[11px] text-muted-foreground">
                <span className="md:hidden">{username}</span>
                <span className="hidden md:inline">Dharan · Check-in</span>
              </span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Button
                key={href}
                variant={isActive(href) ? "secondary" : "ghost"}
                size="sm"
              >
                <Link
                  href={href}
                  aria-current={isActive(href) ? "page" : undefined}
                >
                  <Icon />
                  {label}
                </Link>
              </Button>
            ))}
          </nav>

          {/* Desktop: user + sign out */}
          <div className="hidden items-center gap-2 justify-self-end md:flex">
            <div className="flex items-center gap-2 rounded-full border py-1 pr-3 pl-1">
              <span className="flex size-7 items-center justify-center rounded-full bg-muted text-[11px] font-semibold uppercase">
                {username.slice(0, 2)}
              </span>
              <span className="max-w-[140px] truncate text-xs font-medium">
                {username}
              </span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut />
              Sign out
            </Button>
          </div>

          {/* Mobile: compact icon actions */}
          <div className="flex items-center gap-1.5 md:hidden">
            <Button variant="outline" size="icon">
              <Link href="/scan" aria-label="Open scanner">
                <ScanLine />
              </Link>
            </Button>
            <Button variant="outline" size="icon">
              <Link href="/participants/upload" aria-label="Import CSV">
                <Upload />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Sign out"
              onClick={handleSignOut}
            >
              <LogOut />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-5 md:pt-6">
        <ParticipantsManager />
      </main>
    </div>
  );
}
