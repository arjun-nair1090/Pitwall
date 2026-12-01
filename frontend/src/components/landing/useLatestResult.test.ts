import { act, renderHook, waitFor } from "@testing-library/react";
import axios from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearLatestResultCache, useLatestResult } from "./useLatestResult";

vi.mock("axios");
const get = vi.mocked(axios.get);
const RESULT = { event: "Qatar Grand Prix", year: 2026, country: "Qatar", classification: [] };

beforeEach(() => {
  clearLatestResultCache();
  get.mockReset();
});

describe("useLatestResult", () => {
  it("shares one request between the components that read it", async () => {
    get.mockResolvedValue({ data: RESULT });
    const a = renderHook(() => useLatestResult());
    const b = renderHook(() => useLatestResult());
    await waitFor(() => expect(a.result.current.status).toBe("ready"));
    await waitFor(() => expect(b.result.current.status).toBe("ready"));
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("asks again after a failure instead of replaying it", async () => {
    get.mockRejectedValueOnce({ response: { status: 502, data: { detail: "down" } } }).mockResolvedValue({ data: RESULT });
    const { result } = renderHook(() => useLatestResult());
    await waitFor(() => expect(result.current.status).toBe("error"));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(get).toHaveBeenCalledTimes(2);
  });

  it("reports a season with no classified race as empty", async () => {
    get.mockRejectedValue({ response: { status: 404 } });
    const { result } = renderHook(() => useLatestResult());
    await waitFor(() => expect(result.current).toMatchObject({ status: "error", empty: true }));
  });
});
