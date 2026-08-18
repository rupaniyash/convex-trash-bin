import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import schema from "./schema";
import { api } from "./_generated/api";

const modules = import.meta.glob("./**/*.*s");

function initTest() {
  return convexTest(schema, modules);
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("trashBin", () => {
  test("add creates an entry with expiresAt = deletedAt + ttlMs", async () => {
    const t = initTest();
    const now = Date.now();
    const trashId = await t.mutation(api.functions.add, {
      sourceTable: "notes",
      sourceId: "note1",
      snapshot: { text: "hello" },
      ttlMs: 10_000,
    });

    const items = await t.query(api.functions.list, {});
    expect(items).toHaveLength(1);
    expect(items[0]._id).toBe(trashId);
    expect(items[0].deletedAt).toBe(now);
    expect(items[0].expiresAt).toBe(now + 10_000);
  });

  test("restore returns the snapshot and removes the entry", async () => {
    const t = initTest();
    const trashId = await t.mutation(api.functions.add, {
      sourceTable: "notes",
      sourceId: "note1",
      snapshot: { text: "hello" },
      ttlMs: 10_000,
    });

    const result = await t.mutation(api.functions.restore, { trashId });
    expect(result.snapshot).toEqual({ text: "hello" });
    expect(result.sourceTable).toBe("notes");
    expect(result.sourceId).toBe("note1");

    const items = await t.query(api.functions.list, {});
    expect(items).toHaveLength(0);
  });

  test("restore on an already-restored entry rejects with a clear error", async () => {
    const t = initTest();
    const trashId = await t.mutation(api.functions.add, {
      sourceTable: "notes",
      sourceId: "note1",
      snapshot: { text: "hello" },
      ttlMs: 10_000,
    });
    await t.mutation(api.functions.restore, { trashId });

    await expect(t.mutation(api.functions.restore, { trashId })).rejects.toThrow();
  });

  test("restore on an expired entry rejects with a clear error", async () => {
    const t = initTest();
    const trashId = await t.mutation(api.functions.add, {
      sourceTable: "notes",
      sourceId: "note1",
      snapshot: { text: "hello" },
      ttlMs: 10_000,
    });

    vi.setSystemTime(Date.now() + 10_001);

    await expect(t.mutation(api.functions.restore, { trashId })).rejects.toThrow();
  });

  test("purgeExpired removes only expired entries", async () => {
    const t = initTest();
    const expiredId = await t.mutation(api.functions.add, {
      sourceTable: "notes",
      sourceId: "expired",
      snapshot: { text: "expired" },
      ttlMs: 1_000,
    });
    const liveId = await t.mutation(api.functions.add, {
      sourceTable: "notes",
      sourceId: "live",
      snapshot: { text: "live" },
      ttlMs: 100_000,
    });

    vi.setSystemTime(Date.now() + 2_000);

    await t.mutation(api.functions.purgeExpired, {});

    const items = await t.query(api.functions.list, {});
    expect(items).toHaveLength(1);
    expect(items[0]._id).toBe(liveId);
    expect(items.find((i) => i._id === expiredId)).toBeUndefined();
  });
});
