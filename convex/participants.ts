import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const accessFieldValidator = v.array(
  v.union(v.literal("food"), v.literal("goodies"), v.literal("event")),
);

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
    }),
  },
  returns: v.id("participants"),
  handler: async (ctx, { participant }) => {
    const qrToken = participant.qrToken ?? crypto.randomUUID();
    return await ctx.db.insert("participants", {
      ...participant,
      hasAccessTo: participant.hasAccessTo ?? ["event"],
      qrToken,
    });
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

export const generateQrToken = mutation({
  args: {
    id: v.id("participants"),
  },
  handler: async (ctx, { id }) => {
    const qrToken = crypto.randomUUID();
    await ctx.db.patch("participants", id, { qrToken });
    return qrToken;
  },
});

export const backfillMissingQrTokens = mutation({
  args: {},
  handler: async (ctx) => {
    const participants = await ctx.db.query("participants").collect();
    let updated = 0;

    for (const participant of participants) {
      if (!participant.qrToken) {
        await ctx.db.patch("participants", participant._id, {
          qrToken: crypto.randomUUID(),
        });
        updated++;
      }
    }

    return { updated };
  },
});

export const getByQrToken = query({
  args: { qrToken: v.string() },
  handler: async (ctx, { qrToken }) => {
    return await ctx.db
      .query("participants")
      .withIndex("by_qrToken", (q) => q.eq("qrToken", qrToken))
      .unique();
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
    };
  },
});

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
    const cleanedToken = qrToken.trim();
    const participant = await ctx.db
      .query("participants")
      .withIndex("by_qrToken", (q) => q.eq("qrToken", cleanedToken))
      .unique();

    if (!participant) {
      throw new Error("Invalid QR code: participant not found.");
    }

    if (!participant.rsvp) {
      throw new Error(`${participant.name} has not confirmed their RSVP.`);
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
    if (!participant.checkedInAt) {
      throw new Error(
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

// Append this to convex/participants.ts (it reuses the existing imports).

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
      });
      inserted++;
    }

    return { inserted, skipped };
  },
});
