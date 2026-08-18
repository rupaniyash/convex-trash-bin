/* eslint-disable */
/**
 * Generated `ComponentApi` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type { FunctionReference } from "convex/server";

/**
 * A utility for referencing a Convex component's exposed API.
 *
 * Useful when expecting a parameter like `components.myComponent`.
 * Usage:
 * ```ts
 * async function myFunction(ctx: QueryCtx, component: ComponentApi) {
 *   return ctx.runQuery(component.someFile.someQuery, { ...args });
 * }
 * ```
 */
export type ComponentApi<Name extends string | undefined = string | undefined> =
  {
    functions: {
      add: FunctionReference<
        "mutation",
        "internal",
        { snapshot: any; sourceId: string; sourceTable: string; ttlMs: number },
        string,
        Name
      >;
      list: FunctionReference<
        "query",
        "internal",
        { sourceTable?: string },
        any,
        Name
      >;
      purgeExpired: FunctionReference<"mutation", "internal", {}, any, Name>;
      restore: FunctionReference<
        "mutation",
        "internal",
        { trashId: string },
        any,
        Name
      >;
    };
  };
