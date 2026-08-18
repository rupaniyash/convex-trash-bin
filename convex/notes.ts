import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { components } from "./_generated/api";

const TRASH_TTL_MS = 45_000;

export const listNotes = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("notes").collect();
  },
});

export const createNote = mutation({
  args: { text: v.string() },
  handler: async (ctx, { text }) => {
    return await ctx.db.insert("notes", { text });
  },
});

export const deleteNote = mutation({
  args: { noteId: v.id("notes") },
  handler: async (ctx, { noteId }) => {
    const note = await ctx.db.get(noteId);
    if (!note) {
      throw new Error("Note not found");
    }
    await ctx.runMutation(components.trashBin.functions.add, {
      sourceTable: "notes",
      sourceId: note._id,
      snapshot: { text: note.text },
      ttlMs: TRASH_TTL_MS,
    });
    await ctx.db.delete(noteId);
  },
});
