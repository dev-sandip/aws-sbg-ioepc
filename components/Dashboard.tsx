"use client";

import { useAuthActions, useAuthToken } from "@convex-dev/auth/react";
import { Preloaded, usePreloadedQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { api } from "@/convex/_generated/api";

export function Dashboard({
  preloaded,
}: {
  preloaded: Preloaded<typeof api.currentUser.loggedInUser>;
}) {
  const user = usePreloadedQuery(preloaded);
  const token = useAuthToken();
  const { signOut } = useAuthActions();
  const router = useRouter();

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h1 className="mb-4 text-2xl font-semibold text-gray-900">Home</h1>

        <div className="space-y-3 text-sm text-gray-700">
          <p>
            Signed in as{" "}
            <strong className="font-medium text-gray-900">
              {user?.username ?? "(loading)"}
            </strong>
          </p>
          <p>
            User ID:{" "}
            <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-800">
              {user?.id ?? "…"}
            </code>
          </p>
          <p className="text-gray-500">
            Access token:{" "}
            <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-700">
              {token?.slice(0, 24) ?? "none"}…
            </code>
          </p>
        </div>

        <button
          onClick={async () => {
            await signOut();
            router.push("/signin");
          }}
          className="mt-6 w-full rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          Sign out
        </button>
      </div>
    </main>
  );
}
