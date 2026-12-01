import "server-only";
import { and, eq, ilike, isNull, or, type SQL } from "drizzle-orm";
import { schema as s } from "@/lib/db";
import type { PassCategory } from "@/lib/passCategories";

/** The Passes page's pass-type and search filters, shared with the bulk send so it emails exactly what is listed. */
export function passFilterConditions({ category, q }: { category?: PassCategory | ""; q?: string }): SQL[] {
  const conditions: SQL[] = [];
  if (category) conditions.push(eq(s.passes.category, category));
  if (q) {
    const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
    conditions.push(or(ilike(s.passes.name, like), ilike(s.passes.email, like), ilike(s.passes.code, like), ilike(s.passes.detail, like))!);
  }
  return conditions;
}

/** Valid passes that have never been emailed. */
export const unsentPass = and(isNull(s.passes.emailedAt), isNull(s.passes.revokedAt))!;
