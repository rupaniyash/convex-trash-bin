import { v, ConvexError } from "convex/values";
import { mutation, query } from "./_generated/server";

export const add = mutation({
  args: {
    sourceTable: v.string(),
    sourceId: v.string(),
    snapshot: v.any(),
    ttlMs: v.number(),
  },
  returns: v.id("trashedItems"),
  handler: async (ctx, { sourceTable, sourceId, snapshot, ttlMs }) => {
    const deletedAt = Date.now();
    return await ctx.db.insert("trashedItems", {
      sourceTable,
      sourceId,
      snapshot,
      deletedAt,
      expiresAt: deletedAt + ttlMs,
    });
  },
});

export const list = query({
  args: {
    sourceTable: v.optional(v.string()),
  },
  handler: async (ctx, { sourceTable }) => {
    const items = sourceTable
      ? await ctx.db
          .query("trashedItems")
          .withIndex("by_sourceTable", (q) => q.eq("sourceTable", sourceTable))
          .collect()
      : await ctx.db.query("trashedItems").collect();
    return items.sort((a, b) => b.deletedAt - a.deletedAt);
  },
});

export const restore = mutation({
  args: {
    trashId: v.id("trashedItems"),
  },
  handler: async (ctx, { trashId }) => {
    const item = await ctx.db.get(trashId);
    if (!item || item.expiresAt <= Date.now()) {
      throw new ConvexError("This trash entry has already been restored or expired.");
    }
    await ctx.db.delete(trashId);
    return {
      sourceTable: item.sourceTable,
      sourceId: item.sourceId,
      snapshot: item.snapshot,
    };
  },
});

export const purgeExpired = mutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const expired = await ctx.db
      .query("trashedItems")
      .withIndex("by_expiresAt", (q) => q.lte("expiresAt", now))
      .collect();
    for (const item of expired) {
      await ctx.db.delete(item._id);
    }
  },
});
