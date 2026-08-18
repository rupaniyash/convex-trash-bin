import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  trashedItems: defineTable({
    sourceTable: v.string(),
    sourceId: v.string(),
    snapshot: v.any(),
    deletedAt: v.number(),
    expiresAt: v.number(),
  })
    .index("by_expiresAt", ["expiresAt"])
    .index("by_sourceTable", ["sourceTable"]),
});
