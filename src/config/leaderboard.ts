/**
 * Who sees the leaderboard. Its tab and its pages (the board and each trader's page) are shown only to
 * these wallets for now. This only hides them in the app: the leaderboard the service publishes
 * (GET /leaderboard/<chainId>.json) stays public.
 */
export const LEADERBOARD_VIEWERS: readonly string[] = ["0xB1549E9BD6Da8d0edB0BFC2b2F1d68a76CD0ad06"];

/** Whether the connected wallet sees the leaderboard; false while no wallet is connected. */
export function canSeeLeaderboard(address: string | null | undefined): boolean {
  if (!address) return false;
  const a = address.toLowerCase();
  return LEADERBOARD_VIEWERS.some((v) => v.toLowerCase() === a);
}
