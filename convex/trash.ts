import { v, type Infer } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { components } from "./_generated/api";

const trashItem = v.object({
  _id: v.string(),
  _creationTime: v.number(),
  sourceTable: v.string(),
  sourceId: v.string(),
  snapshot: v.any(),
  deletedAt: v.number(),
  expiresAt: v.number(),
});

export const listTrash = query({
  args: {},
  returns: v.array(trashItem),
  handler: async (ctx): Promise<Array<Infer<typeof trashItem>>> => {
    return await ctx.runQuery(components.trashBin.functions.list, {
      sourceTable: "notes",
    });
  },
});

export const restoreNote = mutation({
  args: { trashId: v.string() },
  handler: async (ctx, { trashId }) => {
    const { snapshot } = await ctx.runMutation(components.trashBin.functions.restore, {
      trashId,
    });
    await ctx.db.insert("notes", snapshot);
  },
});

export const purgeExpired = internalMutation({
  args: {},
  handler: async (ctx) => {
    await ctx.runMutation(components.trashBin.functions.purgeExpired, {});
  },
});
