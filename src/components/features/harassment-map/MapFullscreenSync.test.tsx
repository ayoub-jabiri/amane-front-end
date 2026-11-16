import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FULLSCREEN_SETTLE_MS,
  MapFullscreenSync,
} from "@/components/features/harassment-map/MapFullscreenSync";

const map = vi.hoisted(() => ({
  invalidateSize: vi.fn(),
  scrollWheelZoom: { enable: vi.fn(), disable: vi.fn() },
}));

vi.mock("react-leaflet", () => ({ useMap: () => map }));

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("MapFullscreenSync", () => {
  it("re-measures the map after the layout settles and scopes wheel zoom to full screen", () => {
    vi.useFakeTimers();
    const { rerender } = render(<MapFullscreenSync fullscreen={false} />);
    vi.advanceTimersByTime(FULLSCREEN_SETTLE_MS);
    expect(map.scrollWheelZoom.disable).toHaveBeenCalled();
    map.invalidateSize.mockClear();

    rerender(<MapFullscreenSync fullscreen />);
    expect(map.scrollWheelZoom.enable).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(FULLSCREEN_SETTLE_MS);
    expect(map.invalidateSize).toHaveBeenCalledWith({ pan: false });

    map.invalidateSize.mockClear();
    rerender(<MapFullscreenSync fullscreen={false} />);
    vi.advanceTimersByTime(FULLSCREEN_SETTLE_MS);
    expect(map.invalidateSize).toHaveBeenCalled();
    expect(map.scrollWheelZoom.disable).toHaveBeenCalledTimes(2);
  });
});
