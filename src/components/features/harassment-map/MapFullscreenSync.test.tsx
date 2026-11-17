import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FULLSCREEN_SETTLE_MS,
  MapFullscreenSync,
} from "@/components/features/harassment-map/MapFullscreenSync";

const map = vi.hoisted(() => ({ resize: vi.fn() }));

vi.mock("react-map-gl/maplibre", () => ({ useMap: () => ({ current: map }) }));

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("MapFullscreenSync", () => {
  it("re-measures the map on every toggle, including after the layout settles", () => {
    vi.useFakeTimers();
    const { rerender } = render(<MapFullscreenSync fullscreen={false} />);
    vi.advanceTimersByTime(FULLSCREEN_SETTLE_MS);
    map.resize.mockClear();

    rerender(<MapFullscreenSync fullscreen />);
    vi.advanceTimersByTime(FULLSCREEN_SETTLE_MS);
    expect(map.resize.mock.calls.length).toBeGreaterThanOrEqual(2);

    map.resize.mockClear();
    rerender(<MapFullscreenSync fullscreen={false} />);
    vi.advanceTimersByTime(FULLSCREEN_SETTLE_MS);
    expect(map.resize).toHaveBeenCalled();
  });
});
