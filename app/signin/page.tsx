"use client";

// Place at: app/signin/page.tsx

import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/convex/_generated/api";

import { Button } from "@/components/ui/button";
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

import { AlertCircle, Cloud, Eye, EyeOff, Loader2 } from "lucide-react";

export default function SignIn() {
  const { signIn, pending } = useSignInWithUsernamePassword(api.auth);
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
      {/* Brand */}
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-b from-[#232F3E] to-[#131A22] shadow-sm">
          <Cloud className="size-6 text-[#FF9900]" />
        </div>
        <div className="space-y-0.5">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            AWS Community Day Dharan
          </p>
          <h1 className="text-2xl font-bold tracking-tight">
            Organizer sign in
          </h1>
        </div>
      </div>

      <Card className="w-full max-w-sm shadow-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-base">Welcome back</CardTitle>
          <CardDescription className="text-sm">
            Sign in to manage participants and run the check-in desks.
          </CardDescription>
        </CardHeader>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            const result = await signIn({ username, password });
            if (result.status === "complete") {
              router.push("/");
              return;
            }
            setError(() => {
              switch (result.userError.error) {
                case "USER_NOT_FOUND":
                  return "No account exists with that username.";
                case "INVALID_CREDENTIALS":
                  return "Incorrect username or password.";
                case "PASSWORD_TOO_SHORT":
                  return `Password must be at least ${result.userError.minimumLength} characters.`;
                case "PASSWORD_TOO_LONG":
                  return `Password must be at most ${result.userError.maximumLength} characters.`;
                case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
                  return "Password can't start or end with whitespace.";
                case "RATE_LIMITED":
                  return `Too many attempts. Try again in ${Math.ceil(result.userError.retryAfterMs / 1000)} seconds.`;
                case "OTHER_ERROR":
                  console.error("Sign-in failed:", result.userError.cause);
                  return "Something went wrong. Please try again.";
                default:
                  result.userError satisfies never;
                  return "Something went wrong. Please try again.";
              }
            });
          }}
        >
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                name="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                disabled={pending}
                className="h-11 text-base"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  disabled={pending}
                  className="h-11 pr-11 text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-1 -translate-y-1/2 rounded-md p-2.5 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </CardContent>

          <CardFooter className="flex-col gap-4 pt-6">
            <Button
              type="submit"
              size="lg"
              disabled={pending}
              className="h-11 w-full"
            >
              {pending && <Loader2 className="animate-spin" />}
              {pending ? "Signing in…" : "Sign in"}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              Don&apos;t have an account?{" "}
              <Link
                href="/signup"
                className="font-medium text-foreground underline underline-offset-4"
              >
                Sign up
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>

      {/* Footer */}
      <p className="text-center text-[11px] text-muted-foreground">
        Proudly developed by{" "}
        <a
          href="https://www.dwaar.tech/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Dwaar Tech
        </a>
        {" · "}
        <Link href="/about" className="underline-offset-4 hover:underline">
          About
        </Link>
      </p>
    </main>
  );
}
