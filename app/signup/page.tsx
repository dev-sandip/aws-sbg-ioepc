"use client";

import { useSignUpWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/convex/_generated/api";

export default function SignUp() {
  const { signUp, pending } = useSignUpWithUsernamePassword(api.auth);
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const isSignUEnabled = process.env.NEXT_PUBLIC_ENABLE_SIGNUP === "true";
  if (!isSignUEnabled) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h1 className="mb-6 text-2xl font-semibold text-gray-900">
            Sign up is disabled
          </h1>
          <p className="text-sm text-gray-600">
            Sign up is currently disabled. Please contact the event organizers
            for assistance. Contact Sandip Sapkota (Technical Lead) at AWS SBG
          </p>
        </div>
      </main>
    );
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h1 className="mb-6 text-2xl font-semibold text-gray-900">Sign up</h1>

        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            const result = await signUp({ username, password });
            if (result.status === "complete") {
              router.push("/");
              return;
            }
            setError(() => {
              switch (result.userError.error) {
                case "USERNAME_TAKEN":
                  return "That username is already taken.";
                case "USERNAME_TOO_SHORT":
                  return `Username must be at least ${result.userError.minimumLength} characters.`;
                case "USERNAME_TOO_LONG":
                  return `Username must be at most ${result.userError.maximumLength} characters.`;
                case "USERNAME_HAS_SURROUNDING_WHITESPACE":
                  return "Username can't start or end with whitespace.";
                case "USERNAME_HAS_INVALID_CHARACTERS":
                  return "Username contains characters that aren't allowed.";
                case "PASSWORD_TOO_SHORT":
                  return `Password must be at least ${result.userError.minimumLength} characters.`;
                case "PASSWORD_TOO_LONG":
                  return `Password must be at most ${result.userError.maximumLength} characters.`;
                case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
                  return "Password can't start or end with whitespace.";
                case "PASSWORD_TOO_COMMON":
                  return "This password is one of the most commonly used passwords. Please choose a different one.";
                case "OTHER_ERROR":
                  console.error("Sign-up failed:", result.userError.cause);
                  return "Something went wrong. Please try again.";
                default:
                  result.userError satisfies never;
                  return "Something went wrong. Please try again.";
              }
            });
          }}
        >
          <div>
            <label
              htmlFor="username"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
              disabled={pending}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-gray-900 focus:outline-none disabled:bg-gray-100"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={DEFAULT_MIN_PASSWORD_LENGTH}
              required
              disabled={pending}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-gray-900 focus:outline-none disabled:bg-gray-100"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {pending ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-gray-600">
          Already have an account?{" "}
          <Link href="/signin" className="font-medium text-gray-900 underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
