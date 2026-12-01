// The name of a running session for a one-line status: "Abu Dhabi Grand Prix Qualifying".
// Falls back through the fields OpenF1 does fill in when the meeting name is missing.
export function liveSessionTitle(session: Record<string, any> | null | undefined): string {
  const place = session?.meeting_name || session?.circuit_short_name || session?.location || session?.country || "Session";
  return `${place} ${session?.session_name ?? ""}`.trim();
}
