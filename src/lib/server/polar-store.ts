import type { SupabaseClient } from "@supabase/supabase-js";
import type { MusicPolarStore } from "@/lib/server/polar-grants";

/** Supabase-backed MusicPolarStore — every write goes through SECURITY DEFINER RPCs. */

type RpcResult = { ok?: boolean; status?: string } | null;

function grantOutcome(data: unknown): "granted" | "duplicate" {
  const result = (data ?? {}) as RpcResult;
  return result?.status === "duplicate" ? "duplicate" : "granted";
}

export function createSupabaseMusicPolarStore(admin: SupabaseClient): MusicPolarStore {
  return {
    async claimEvent(eventId, type) {
      const { error } = await admin.from("music_polar_events").insert({ event_id: eventId, type, status: "received" });
      if (!error) return true;
      if (error.code === "23505") return false; // unique_violation → already claimed
      throw new Error(`claimEvent failed: ${error.message}`);
    },

    async markEventProcessed(eventId) {
      const { error } = await admin
        .from("music_polar_events")
        .update({ status: "processed", processed_at: new Date().toISOString() })
        .eq("event_id", eventId);
      if (error) throw new Error(`markEventProcessed failed: ${error.message}`);
    },

    async releaseEvent(eventId) {
      await admin.from("music_polar_events").delete().eq("event_id", eventId);
    },

    async findUserIdByEmail(email) {
      const { data, error } = await admin.rpc("music_find_user_by_email", { p_email: email.toLowerCase() });
      if (error) throw new Error(`findUserIdByEmail failed: ${error.message}`);
      return typeof data === "string" && data.length > 0 ? data : null;
    },

    async grantCoins({ userId, paidCoins, bonusCoins, reason, ref }) {
      const { data, error } = await admin.rpc("music_grant_coins", {
        p_user_id: userId,
        p_paid: paidCoins,
        p_bonus: bonusCoins,
        p_reason: reason,
        p_ref: ref,
      });
      if (error) throw new Error(`grantCoins failed: ${error.message}`);
      return grantOutcome(data);
    },

    async grantPass({ userId, days, reason, ref }) {
      const { data, error } = await admin.rpc("music_grant_pass", {
        p_user_id: userId,
        p_days: days,
        p_reason: reason,
        p_ref: ref,
      });
      if (error) throw new Error(`grantPass failed: ${error.message}`);
      return grantOutcome(data);
    },
  };
}
