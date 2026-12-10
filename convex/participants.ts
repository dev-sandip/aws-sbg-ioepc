// Place at: convex/participants.ts
import { ConvexError, v } from "convex/values";
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";

const accessFieldValidator = v.array(
  v.union(v.literal("food"), v.literal("goodies"), v.literal("event")),
);

// ---------------------------------------------------------------------------
// Structured scan errors. ConvexError data reaches the client intact in
// production (plain Error messages get replaced by "Server Error").
// ---------------------------------------------------------------------------
type ScanErrorCode = "NOT_FOUND" | "NO_RSVP" | "NO_ACCESS" | "NOT_CHECKED_IN";

function scanError(code: ScanErrorCode, message: string): never {
  throw new ConvexError({ code, message });
}

// ---------------------------------------------------------------------------
// Ticket ID helpers
// Short, human-friendly, unique. Example: ACD-7K4M9Q
// Alphabet skips look-alike characters (0, O, 1, I, L).
// ---------------------------------------------------------------------------
const TICKET_PREFIX = "ACD";
const TICKET_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function randomTicketId() {
  const hex = crypto.randomUUID().replace(/-/g, "");
  let code = "";
  for (let i = 0; i < 6; i++) {
    const byte = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    code += TICKET_ALPHABET[byte % TICKET_ALPHABET.length];
  }
  return `${TICKET_PREFIX}-${code}`;
}

async function generateUniqueTicketId(ctx: MutationCtx) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const ticketId = randomTicketId();
    const clash = await ctx.db
      .query("participants")
      .withIndex("by_ticketId", (q) => q.eq("ticketId", ticketId))
      .first();
    if (!clash) return ticketId;
  }
  throw new Error("Could not generate a unique ticket ID. Please try again.");
}

/** Accepts "acd-7k4m9q", "7K4M9Q", "#7K4M9Q", "ACD7K4M9Q" and returns "ACD-7K4M9Q". */
function normalizeTicketId(input: string) {
  const cleaned = input
    .trim()
    .toUpperCase()
    .replace(/^#/, "")
    .replace(/\s+/g, "");

  if (/^[A-Z0-9]{6}$/.test(cleaned)) return `${TICKET_PREFIX}-${cleaned}`;
  if (/^ACD[A-Z0-9]{6}$/.test(cleaned)) {
    return `${TICKET_PREFIX}-${cleaned.slice(3)}`;
  }
  return cleaned;
}

/** Finds a participant by QR token first, then by ticket ID. */
async function findByCode(ctx: QueryCtx, code: string) {
  const raw = code.trim();
  if (!raw) return null;

  const byQr = await ctx.db
    .query("participants")
    .withIndex("by_qrToken", (q) => q.eq("qrToken", raw))
    .unique();
  if (byQr) return byQr;

  return await ctx.db
    .query("participants")
    .withIndex("by_ticketId", (q) => q.eq("ticketId", normalizeTicketId(raw)))
    .unique();
}

/** Adds a participant and returns the new participant ID. */
export const addParticipant = mutation({
  args: {
    participant: v.object({
      rsvp: v.boolean(),
      rsvpedOn: v.optional(v.string()),
      name: v.string(),
      email: v.string(),
      institute: v.optional(v.string()),
      currentStatus: v.optional(v.string()),
      hasAccessTo: v.optional(accessFieldValidator),
      qrToken: v.optional(v.string()),
      ticketId: v.optional(v.string()),
    }),
  },
  returns: v.id("participants"),
  handler: async (ctx, { participant }) => {
    const qrToken = participant.qrToken ?? crypto.randomUUID();
    const ticketId =
      participant.ticketId ?? (await generateUniqueTicketId(ctx));

    return await ctx.db.insert("participants", {
      ...participant,
      hasAccessTo: participant.hasAccessTo ?? ["event"],
      qrToken,
      ticketId,
    });
  },
});

/** Bulk inserts participants. Skips emails that already exist. */
export const bulkAddParticipants = mutation({
  args: {
    participants: v.array(
      v.object({
        name: v.string(),
        email: v.string(),
        institute: v.optional(v.string()),
        rsvp: v.boolean(),
        rsvpedOn: v.optional(v.string()),
      }),
    ),
  },
  returns: v.object({
    inserted: v.number(),
    skipped: v.number(),
  }),
  handler: async (ctx, { participants }) => {
    let inserted = 0;
    let skipped = 0;

    for (const p of participants) {
      const email = p.email.trim().toLowerCase();

      const existing = await ctx.db
        .query("participants")
        .withIndex("by_email", (q) => q.eq("email", email))
        .first();

      if (existing) {
        skipped++;
        continue;
      }

      await ctx.db.insert("participants", {
        name: p.name.trim(),
        email,
        institute: p.institute?.trim() || undefined,
        rsvp: p.rsvp,
        rsvpedOn: p.rsvpedOn,
        // Everyone gets full access
        hasAccessTo: ["event", "food", "goodies"],
        qrToken: crypto.randomUUID(),
        ticketId: await generateUniqueTicketId(ctx),
      });
      inserted++;
    }

    return { inserted, skipped };
  },
});

/** Returns all participants. */
export const listParticipants = query({
  args: {},
  handler: async (ctx) => {
    const participants = await ctx.db.query("participants").collect();
    return participants.map((participant) => ({
      ...participant,
      hasAccessTo: participant.hasAccessTo ?? ["event"],
    }));
  },
});

/** Applies a partial update to a participant. */
export const updateParticipant = mutation({
  args: {
    id: v.id("participants"),
    patch: v.object({
      rsvp: v.optional(v.boolean()),
      rsvpedOn: v.optional(v.string()),
      name: v.optional(v.string()),
      email: v.optional(v.string()),
      institute: v.optional(v.string()),
      currentStatus: v.optional(v.string()),
      hasAccessTo: v.optional(accessFieldValidator),
      qrToken: v.optional(v.string()),
    }),
  },
  returns: v.null(),
  handler: async (ctx, { id, patch }) => {
    await ctx.db.patch("participants", id, patch);
  },
});

/** Deletes a participant by ID. */
export const deleteParticipant = mutation({
  args: { id: v.id("participants") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    await ctx.db.delete("participants", id);
  },
});

/** Returns a participant by ID. */
export const getParticipant = query({
  args: { id: v.id("participants") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const storeQrToken = mutation({
  args: {
    id: v.id("participants"),
    qrToken: v.string(),
  },
  handler: async (ctx, { id, qrToken }) => {
    await ctx.db.patch("participants", id, { qrToken });
  },
});

/** Rotates the QR token AND the ticket ID together, so the old ones stop working. */
export const generateQrToken = mutation({
  args: {
    id: v.id("participants"),
  },
  handler: async (ctx, { id }) => {
    const qrToken = crypto.randomUUID();
    const ticketId = await generateUniqueTicketId(ctx);
    await ctx.db.patch("participants", id, { qrToken, ticketId });
    return qrToken;
  },
});

/** Fills in any missing QR tokens and ticket IDs (for existing participants). */
export const backfillMissingQrTokens = mutation({
  args: {},
  handler: async (ctx) => {
    const participants = await ctx.db.query("participants").collect();
    let updated = 0;

    for (const participant of participants) {
      const patch: { qrToken?: string; ticketId?: string } = {};

      if (!participant.qrToken) patch.qrToken = crypto.randomUUID();
      if (!participant.ticketId) {
        patch.ticketId = await generateUniqueTicketId(ctx);
      }

      if (Object.keys(patch).length > 0) {
        await ctx.db.patch("participants", participant._id, patch);
        updated++;
      }
    }

    return { updated };
  },
});

/** Looks up a participant by QR token OR ticket ID (used by the scanner). */
export const getByQrToken = query({
  args: { qrToken: v.string() },
  handler: async (ctx, { qrToken }) => {
    return await findByCode(ctx, qrToken);
  },
});

export const getPublicTicketByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const normalized = email.trim().toLowerCase();
    if (!normalized) return null;

    const participant = await ctx.db
      .query("participants")
      .withIndex("by_email", (q) => q.eq("email", normalized))
      .unique();

    if (!participant) return null;

    return {
      name: participant.name,
      email: participant.email,
      institute: participant.institute,
      rsvp: participant.rsvp,
      hasAccessTo: participant.hasAccessTo,
      qrToken: participant.qrToken,
      ticketId: participant.ticketId,
    };
  },
});

/** Marks a checkpoint. `qrToken` may be a scanned QR token OR a typed ticket ID. */
export const markCheckpointByQr = mutation({
  args: {
    qrToken: v.string(),
    station: v.union(
      v.literal("event"),
      v.literal("food"),
      v.literal("goodies"),
    ),
  },
  handler: async (ctx, { qrToken, station }) => {
    const participant = await findByCode(ctx, qrToken);

    if (!participant) {
      scanError("NOT_FOUND", "No participant matches this code.");
    }

    if (!participant.rsvp) {
      scanError("NO_RSVP", `${participant.name} has not confirmed their RSVP.`);
    }

    // Enforce access: a pass can only be used at the desks it grants.
    const access = participant.hasAccessTo ?? ["event"];
    if (!access.includes(station)) {
      scanError(
        "NO_ACCESS",
        `${participant.name} does not have ${station} access. Their pass covers: ${access.join(", ")}.`,
      );
    }

    const now = Date.now();

    // 1. Registration / Event Entry
    if (station === "event") {
      if (participant.checkedInAt) {
        return {
          status: "already_claimed" as const,
          message: `${participant.name} is already registered at the event.`,
          participant,
        };
      }

      await ctx.db.patch(participant._id, {
        checkedInAt: now,
        currentStatus: "Event Registered",
      });

      const updated = await ctx.db.get(participant._id);
      return {
        status: "success" as const,
        message: `Event registration marked for ${participant.name}!`,
        participant: updated,
      };
    }

    // Require Event Registration before Food or Goodies
    // (only when the pass includes event access, otherwise they could never claim)
    if (access.includes("event") && !participant.checkedInAt) {
      scanError(
        "NOT_CHECKED_IN",
        `${participant.name} has not registered at the Event desk yet.`,
      );
    }

    // 2. Food Distribution
    if (station === "food") {
      if (participant.foodClaimedAt) {
        return {
          status: "already_claimed" as const,
          message: `${participant.name} already claimed Food.`,
          participant,
        };
      }

      await ctx.db.patch(participant._id, {
        foodClaimedAt: now,
        currentStatus: "Food Claimed",
      });

      const updated = await ctx.db.get(participant._id);
      return {
        status: "success" as const,
        message: `Food marked for ${participant.name}!`,
        participant: updated,
      };
    }

    // 3. Goodies / Swag Distribution
    if (participant.goodiesClaimedAt) {
      return {
        status: "already_claimed" as const,
        message: `${participant.name} already claimed Goodies.`,
        participant,
      };
    }

    await ctx.db.patch(participant._id, {
      goodiesClaimedAt: now,
      currentStatus: "Goodies Claimed",
    });

    const updated = await ctx.db.get(participant._id);
    return {
      status: "success" as const,
      message: `Goodies marked for ${participant.name}!`,
      participant: updated,
    };
  },
});
