/**
 * 單表投影 → 可選 adapter（正典修正）。
 *
 * 衝突與裁決依據：Gemini 設計假設 NoCodeBackend 單表；正典為
 * Supabase SSOT、Blue 取代 Aitable（2026-12-18 六項裁決）。
 * 因此投影層做成 adapter：supabase 為預設（正典），single-table 僅為
 * 可選相容投影，不默默採用單表限制、也不綁定 NoCodeBackend。
 * 本模組只產生投影列（純函式），不連線、不部署、不碰 secret 值。
 */
import { canonicalJson, computeCanonicalHash } from "./canonical.js";
import { assertValidOmniSpace, type OmniSpace } from "./schema.js";

export type ProjectionAdapter = "supabase" | "single-table";

export interface Projection {
  adapter: ProjectionAdapter;
  table: string;
  row: Record<string, unknown>;
}

export function toProjection(space: OmniSpace, adapter: ProjectionAdapter = space.storage?.adapter ?? "supabase"): Projection {
  assertValidOmniSpace(space);
  if (adapter === "supabase") {
    return {
      adapter,
      table: space.storage?.table ?? "omni_spaces",
      row: {
        id: space.core.uuid,
        slug: space.slug,
        name: space.name,
        description: space.description,
        tags: space.tags,
        version: space.core.version,
        lifecycle_phase: space.lifecycle.phase,
        governance: space.governance,
        presentation: space.presentation ?? null,
        slots: space.slots,
        shared_context_uris: space.sharedContextUris,
        agent_bindings: space.agentBindings,
        canonical_hash: space.governance.trustworthy.canonicalHash ?? computeCanonicalHash(space),
        is_frozen: space.governance.trustworthy.isFrozen,
        updated_at: space.updatedAt,
        deleted_at: space.deletedAt ?? null,
      },
    };
  }
  // single-table：可選相容投影（Gemini 假設），非正典預設。
  return {
    adapter,
    table: space.storage?.table ?? "omni_space_single_table",
    row: {
      pk: `SPACE#${space.slug}`,
      sk: `SPACE#${space.core.uuid}`,
      entity_type: "OmniSpace",
      slug: space.slug,
      canonical_hash: space.governance.trustworthy.canonicalHash ?? computeCanonicalHash(space),
      payload: canonicalJson(space),
      updated_at: space.updatedAt,
      deleted_at: space.deletedAt ?? null,
    },
  };
}
