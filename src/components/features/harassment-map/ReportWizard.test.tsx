import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReportWizard } from "@/components/features/harassment-map/ReportWizard";
import {
  clearReportDraft,
  setReportDraft,
} from "@/components/features/harassment-map/reportDraft";
import {
  getHarassmentCategories,
  getHarassmentCities,
  getHarassmentGuidanceLinks,
  getHarassmentPeriods,
  resetHarassmentSession,
} from "@/lib/api/harassment";
import { snapToCell } from "@/lib/geo/snapToCell";
import { ar } from "@/messages/ar";

const t = ar.mapReport;
const [harassmentCities, harassmentCategories, harassmentPeriods, harassmentGuidanceLinks] =
  await Promise.all([
    getHarassmentCities("ar"),
    getHarassmentCategories("ar"),
    getHarassmentPeriods("ar"),
    getHarassmentGuidanceLinks("ar"),
  ]);
const [city] = harassmentCities;
const [area] = city.areas;

function renderWizard() {
  render(
    <ReportWizard
      cities={harassmentCities}
      categories={harassmentCategories}
      periods={harassmentPeriods}
      guidanceLinks={harassmentGuidanceLinks}
      t={t}
      mapLabels={ar.mapView}
    />,
  );
  return userEvent.setup();
}

async function pickArea(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(
    screen.getByLabelText(`${t.position.city}:`),
    city.id,
  );
  await user.selectOptions(
    screen.getByLabelText(`${t.position.area}:`),
    area.id,
  );
}

const next = () => screen.getByRole("button", { name: t.next });
const alertText = () => screen.getByRole("alert").textContent;

afterEach(() => {
  clearReportDraft();
  resetHarassmentSession();
});

describe("ReportWizard", () => {
  it("asks for no free text at any step (no name, phone, address or narrative fields)", async () => {
    const user = renderWizard();
    const assertNoText = () => {
      expect(screen.queryAllByRole("textbox")).toHaveLength(0);
      expect(
        document.querySelector(
          "input[type=text], input[type=tel], input[type=email], textarea, input[type=file]",
        ),
      ).toBeNull();
    };
    assertNoText();
    await pickArea(user);
    await user.click(next());
    assertNoText();
    await user.click(screen.getByRole("radio", { name: /ملاحقة/ }));
    await user.click(
      screen.getByRole("radio", { name: harassmentPeriods[0].label }),
    );
    await user.click(next());
    assertNoText();
  });

  it("can't submit without a position, category, period and consent", async () => {
    const user = renderWizard();
    await user.click(next());
    expect(alertText()).toContain(t.positionRequired);

    await pickArea(user);
    expect(screen.getByText(area.label)).toBeTruthy();
    await user.click(next());

    await user.click(next());
    expect(alertText()).toContain(t.required);
    await user.click(screen.getByRole("radio", { name: /ملاحقة/ }));
    await user.click(next());
    expect(alertText()).toContain(t.required);
    await user.click(
      screen.getByRole("radio", { name: harassmentPeriods[2].label }),
    );
    await user.click(next());

    await user.click(screen.getByRole("button", { name: t.submit }));
    expect(alertText()).toContain(t.consentRequired);

    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: t.submit }));
    expect(
      await screen.findByText(t.confirmation.title, {}, { timeout: 3000 }),
    ).toBeTruthy();
  });

  it("links an evidence receipt: optional, checked on the client, and only when the step is offered", async () => {
    const user = userEvent.setup();
    render(
      <ReportWizard
        cities={harassmentCities}
        categories={harassmentCategories}
        periods={harassmentPeriods}
        guidanceLinks={harassmentGuidanceLinks}
        t={t}
        mapLabels={ar.mapView}
        evidence={ar.evidence.reportStep}
      />,
    );
    await pickArea(user);
    await user.click(next());
    await user.click(screen.getByRole("radio", { name: /ملاحقة/ }));
    await user.click(screen.getByRole("radio", { name: harassmentPeriods[0].label }));
    await user.click(next());
    await user.click(screen.getByRole("checkbox", { name: t.consent.checkbox }));

    const field = screen.getByLabelText(ar.evidence.reportStep.label);
    await user.type(field, "EV-2026-NOPE00");
    await user.click(screen.getByRole("button", { name: t.submit }));
    expect(alertText()).toContain(ar.evidence.reportStep.invalid);

    await user.clear(field);
    await user.type(field, "ev-2026-k7m2qx");
    await user.click(screen.getByRole("button", { name: t.submit }));
    expect(await screen.findByText(t.confirmation.title, {}, { timeout: 3000 })).toBeTruthy();
  });

  it("starts from a place handed over by the map, without asking again", () => {    setReportDraft({ position: snapToCell(33.59, -7.61), label: area.label });
    renderWizard();
    expect(screen.getByText(area.label)).toBeTruthy();
    expect(screen.queryByLabelText(`${t.position.city}:`)).toBeNull();
    expect(
      screen.getByRole("button", { name: t.position.change }),
    ).toBeTruthy();
  });

  it("asks for the device location only on request and keeps just the snapped cell", async () => {
    const getCurrentPosition = vi.fn(
      (success: (position: GeolocationPosition) => void) =>
        success({
          coords: { latitude: 34.020882, longitude: -6.84165 },
        } as GeolocationPosition),
    );
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });
    try {
      const user = renderWizard();
      expect(getCurrentPosition).not.toHaveBeenCalled();
      await user.click(screen.getByRole("button", { name: t.position.locate }));
      expect(getCurrentPosition).toHaveBeenCalledOnce();
      expect(screen.getByText(t.position.selected)).toBeTruthy();
    } finally {
      Reflect.deleteProperty(navigator, "geolocation");
    }
  });

  it("cancel clears every answer", async () => {
    const user = renderWizard();
    await pickArea(user);
    await user.click(next());
    await user.click(screen.getByRole("radio", { name: /تعليقات/ }));

    await user.click(screen.getByRole("button", { name: t.cancel }));

    expect(screen.getByRole("status").textContent).toContain(t.cancelled);
    expect(screen.queryByText(area.label)).toBeNull();
    const resetCity = screen.getByLabelText(
      `${t.position.city}:`,
    ) as HTMLSelectElement;
    expect(resetCity.value).toBe("");
  });
});
