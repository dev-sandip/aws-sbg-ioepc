import { PublicTicketLookup } from "@/components/PublicTicketLookup";

export default async function PublicTicketPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  const resolvedParams = await searchParams;
  const email =
    typeof resolvedParams.email === "string" ? resolvedParams.email : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <PublicTicketLookup initialEmail={email} />
    </main>
  );
}
