"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { useSeasonCalendar } from "@/hooks/useRaceData";
import { formatRaceDate, nextRace } from "@/lib/season";
import { liveSessionTitle } from "@/lib/sessionTitle";
import { useF1Store } from "@/store/useTelemetryStore";
import { useLatestResult } from "./useLatestResult";

// The landing page's calls to action follow the calendar. Most days nothing is live, and sending
// people to an empty timing screen is where the bounce came from, so between sessions the page
// leads with the latest race instead and keeps live timing for when there is something to watch.
export default function HeroActions() {
  const session = useF1Store((s) => s.activeSession);
  const live = session?.live === true;
  const latest = useLatestResult();
  const calendar = useSeasonCalendar(new Date().getFullYear());
  const upcoming = calendar.status === "ready" ? nextRace(calendar.data) : null;
  const seasonOver = calendar.status === "ready" && !upcoming;

  if (live) {
    return (
      <>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/live" className={buttonClass({ variant: "primary" })}>
            <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-white motion-reduce:animate-none" />
            Open live timing
          </Link>
          <Link href="/map" className={buttonClass({ variant: "secondary" })}>Track map</Link>
        </div>
        <p className="mt-4 text-sm text-mute">
          <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-live">Live now</span>{" "}
          {liveSessionTitle(session)}
        </p>
      </>
    );
  }

  const debrief = latest.status === "ready"
    ? { href: `/debrief?year=${latest.data.year}&race=${encodeURIComponent(latest.data.event)}`, label: `Read the ${latest.data.event} debrief` }
    : { href: "/debrief", label: "Read the latest race debrief" };

  return (
    <>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link href={debrief.href} className={buttonClass({ variant: "primary" })}>{debrief.label}</Link>
        {seasonOver ? (
          <Link href="/stats" className={buttonClass({ variant: "secondary" })}>Season stats</Link>
        ) : (
          <Link href="/championship" className={buttonClass({ variant: "secondary" })}>Championship odds</Link>
        )}
      </div>
      {/* A line is held for the next race while the calendar loads, so nothing below jumps when it arrives. */}
      <div className="mt-4 min-h-5">
        {upcoming && (
          <Link href="/predictions" className="group inline-flex flex-wrap items-baseline gap-x-2 text-sm text-mute transition-colors hover:text-chalk">
            <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-faint">Next race</span>
            <span>
              <span className="text-chalk">{upcoming.event_name}</span>, {formatRaceDate(upcoming.race_start_utc)}.
            </span>
            <span className="inline-flex items-center gap-1 underline decoration-edge underline-offset-4 group-hover:decoration-chalk">
              Call the podium
              <ArrowRight aria-hidden className="h-3.5 w-3.5" />
            </span>
          </Link>
        )}
      </div>
    </>
  );
}
