import { Id } from "@/convex/_generated/dataModel";
import { ParticipantQr } from "@/components/ParticipantQr";

export default async function TicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <ParticipantQr participantId={id as Id<"participants">} />
    </main>
  );
}
