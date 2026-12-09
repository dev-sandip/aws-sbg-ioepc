import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({}),
  participants: defineTable({
    rsvp: v.boolean(),
    rsvpedOn: v.optional(v.string()),
    name: v.string(),
    email: v.string(),
    institute: v.optional(v.string()),
    currentStatus: v.optional(v.string()),
    hasAccessTo: v.optional(
      v.array(
        v.union(v.literal("food"), v.literal("goodies"), v.literal("event")),
      ),
    ),
    qrToken: v.optional(v.string()),
    checkedInAt: v.optional(v.number()),
    foodClaimedAt: v.optional(v.number()),
    goodiesClaimedAt: v.optional(v.number()),
    ticketId: v.optional(v.string()),
  })
    .index("by_email", ["email"])
    .index("by_qrToken", ["qrToken"])
    .index("by_ticketId", ["ticketId"]),
});
