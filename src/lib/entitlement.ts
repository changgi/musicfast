import { isPassActive } from "@/lib/format";

export type EntitlementAccess = {
  passActive: boolean;
  unlocked: readonly string[];
};

export type AccessibleTrack = { id: string; free: boolean };

/** True when the listener may stream the full track and download it. */
export function isTrackEntitled(track: AccessibleTrack, access: EntitlementAccess): boolean {
  if (track.free) return true;
  if (access.passActive) return true;
  return access.unlocked.includes(track.id);
}

export type TrackLockState = "free" | "pass" | "unlocked" | "locked";

export function trackLockState(track: AccessibleTrack, access: EntitlementAccess): TrackLockState {
  if (track.free) return "free";
  if (access.passActive) return "pass";
  if (access.unlocked.includes(track.id)) return "unlocked";
  return "locked";
}

/** Build the access object from a wallet row. */
export function accessFromWallet(wallet: { passExpiresAt: string | null } | null, unlocked: readonly string[], now?: number): EntitlementAccess {
  return { passActive: isPassActive(wallet?.passExpiresAt ?? null, now), unlocked };
}

export const LOCK_LABEL: Record<TrackLockState, string> = {
  free: "무료 공개",
  pass: "패스 이용 중",
  unlocked: "잠금 해제됨",
  locked: "잠금",
};
