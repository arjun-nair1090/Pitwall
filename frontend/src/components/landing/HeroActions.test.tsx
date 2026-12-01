import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HeroActions from "./HeroActions";
import { useF1Store } from "@/store/useTelemetryStore";

const calendar = vi.fn();
const latest = vi.fn();
vi.mock("@/hooks/useRaceData", () => ({ useSeasonCalendar: () => calendar() }));
vi.mock("./useLatestResult", () => ({ useLatestResult: () => latest() }));
vi.mock("next/link", () => ({ default: ({ children, href, ...rest }: any) => <a href={href} {...rest}>{children}</a> }));

const LOADING = { status: "loading", retry: vi.fn() };
const CALENDAR = { status: "ready", retry: vi.fn(), data: [
  { round: 23, country: "Qatar", location: "Lusail", event_name: "Qatar Grand Prix", race_start_utc: "2020-11-29T16:00:00Z" },
  { round: 24, country: "UAE", location: "Yas Marina", event_name: "Abu Dhabi Grand Prix", race_start_utc: "2999-12-06T13:00:00Z" },
] };
const SEASON_OVER = { status: "ready", retry: vi.fn(), data: [CALENDAR.data[0]] };
const LATEST = { status: "ready", retry: vi.fn(), data: { event: "Qatar Grand Prix", year: 2026, country: "Qatar", classification: [] } };

beforeEach(() => {
  useF1Store.setState({ activeSession: null } as any);
  calendar.mockReset().mockReturnValue(LOADING);
  latest.mockReset().mockReturnValue(LOADING);
});

describe("HeroActions", () => {
  it("leads with the latest race's debrief when nothing is live", () => {
    latest.mockReturnValue(LATEST);
    render(<HeroActions />);
    const debrief = screen.getByRole("link", { name: "Read the Qatar Grand Prix debrief" });
    expect(debrief).toHaveAttribute("href", "/debrief?year=2026&race=Qatar%20Grand%20Prix");
    expect(screen.queryByRole("link", { name: /live timing/i })).not.toBeInTheDocument();
  });

  it("still offers a debrief while the latest race is loading or unavailable", () => {
    render(<HeroActions />);
    expect(screen.getByRole("link", { name: "Read the latest race debrief" })).toHaveAttribute("href", "/debrief");
    latest.mockReturnValue({ status: "error", message: "x", empty: false, retry: vi.fn() });
    render(<HeroActions />);
    expect(screen.getAllByRole("link", { name: "Read the latest race debrief" })).toHaveLength(2);
  });

  it("points at the title fight and the next race while the season is running", () => {
    calendar.mockReturnValue(CALENDAR);
    render(<HeroActions />);
    expect(screen.getByRole("link", { name: "Championship odds" })).toHaveAttribute("href", "/championship");
    const next = screen.getByRole("link", { name: /Abu Dhabi Grand Prix/ });
    expect(next).toHaveAttribute("href", "/predictions");
    expect(next).toHaveTextContent("6 Dec 2999");
    expect(next).toHaveTextContent(/call the podium/i);
  });

  it("offers the final standings once the season is over", () => {
    calendar.mockReturnValue(SEASON_OVER);
    render(<HeroActions />);
    expect(screen.getByRole("link", { name: "Season stats" })).toHaveAttribute("href", "/stats");
    expect(screen.queryByRole("link", { name: "Championship odds" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /predictions|call the podium/i })).not.toBeInTheDocument();
  });

  it("switches to live timing while a session is running", () => {
    latest.mockReturnValue(LATEST);
    calendar.mockReturnValue(CALENDAR);
    useF1Store.setState({ activeSession: { live: true, meeting_name: "Abu Dhabi Grand Prix", session_name: "Qualifying" } } as any);
    render(<HeroActions />);
    expect(screen.getByRole("link", { name: /Open live timing/ })).toHaveAttribute("href", "/live");
    expect(screen.getByRole("link", { name: "Track map" })).toHaveAttribute("href", "/map");
    expect(screen.getByText(/Abu Dhabi Grand Prix Qualifying/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /debrief/i })).not.toBeInTheDocument();
  });

  it("does not treat the latest finished session as live", () => {
    useF1Store.setState({ activeSession: { live: false, meeting_name: "Qatar Grand Prix", session_name: "Race" } } as any);
    render(<HeroActions />);
    expect(screen.queryByRole("link", { name: /Open live timing/ })).not.toBeInTheDocument();
  });
});
