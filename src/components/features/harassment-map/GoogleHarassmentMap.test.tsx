import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ar } from "@/messages/ar";
import { selectAggregatedAreas, ALL_FILTERS } from "@/lib/api/harassment";

const state = vi.hoisted(() => ({ markerShouldThrow: false }));

vi.mock("@vis.gl/react-google-maps", () => ({
  APIProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="google-provider">{children}</div>
  ),
  Map: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AdvancedMarker: ({ children }: { children: React.ReactNode }) => {
    if (state.markerShouldThrow) throw new Error("map torn down");
    return <div>{children}</div>;
  },
}));

const t = ar.harassmentMap;
const areas = selectAggregatedAreas(ALL_FILTERS);

async function renderMap() {
  vi.resetModules();
  const { GoogleHarassmentMap } =
    await import("@/components/features/harassment-map/GoogleHarassmentMap");
  return render(
    <GoogleHarassmentMap
      areas={areas}
      selectedId={null}
      onSelect={() => {}}
      describe={(area) => area.name}
      fallback={<p>schematic</p>}
      t={t}
    />,
  );
}

afterEach(() => vi.unstubAllEnvs());

describe("GoogleHarassmentMap", () => {
  it("uses the schematic fallback when no API key is configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY", "");
    await renderMap();
    expect(screen.getByText("schematic")).toBeTruthy();
    expect(screen.queryByTestId("google-provider")).toBeNull();
  });

  it("loads nothing from Google until the visitor consents", async () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY", "test-key");
    await renderMap();
    expect(screen.queryByTestId("google-provider")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: t.google.load }));
    expect(screen.getByTestId("google-provider")).toBeTruthy();
    expect(screen.getAllByRole("button", { pressed: false })).toHaveLength(
      areas.length,
    );
  });

  it("lets the visitor choose the schematic map instead", async () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY", "test-key");
    await renderMap();
    await userEvent.click(
      screen.getByRole("button", { name: t.google.useSimple }),
    );
    expect(screen.getByText("schematic")).toBeTruthy();
    expect(screen.queryByTestId("google-provider")).toBeNull();
  });

  it("falls back to the schematic map instead of crashing when Google fails", async () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY", "test-key");
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    state.markerShouldThrow = true;
    try {
      await renderMap();
      await userEvent.click(
        screen.getByRole("button", { name: t.google.load }),
      );
      expect(screen.getByRole("alert").textContent).toContain(t.google.error);
      expect(screen.getByText("schematic")).toBeTruthy();
    } finally {
      state.markerShouldThrow = false;
      consoleError.mockRestore();
    }
  });
});
