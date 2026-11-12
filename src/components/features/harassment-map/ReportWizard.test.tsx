import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ReportWizard } from "@/components/features/harassment-map/ReportWizard";
import {
  harassmentCategories,
  harassmentGuidanceLinks,
  harassmentPeriods,
  harassmentRegions,
} from "@/data/harassment";
import { getMessages } from "@/lib/i18n";

const t = getMessages().mapReport;

function renderWizard() {
  render(
    <ReportWizard
      regions={harassmentRegions}
      categories={harassmentCategories}
      periods={harassmentPeriods}
      guidanceLinks={harassmentGuidanceLinks}
      t={t}
    />,
  );
  return userEvent.setup();
}

describe("ReportWizard", () => {
  it("asks for no identifying free text (no name, phone, address or narrative fields)", () => {
    renderWizard();
    expect(screen.queryAllByRole("textbox")).toHaveLength(0);
    expect(
      document.querySelector(
        "input[type=tel], input[type=email], textarea, input[type=file]",
      ),
    ).toBeNull();
  });

  it("does not advance without a region", async () => {
    const user = renderWizard();
    await user.click(screen.getByRole("button", { name: t.next }));
    expect(screen.getByRole("alert").textContent).toContain(t.required);
  });

  it("requires consent, then shows the simulated confirmation", async () => {
    const user = renderWizard();
    await user.selectOptions(
      screen.getByLabelText(`${t.region.label}:`),
      "oriental",
    );
    await user.click(screen.getByRole("button", { name: t.next }));

    await user.click(await screen.findByRole("radio", { name: /ملاحقة/ }));
    await user.click(screen.getByRole("button", { name: t.next }));

    await user.click(await screen.findByRole("button", { name: t.submit }));
    expect(screen.getByRole("alert").textContent).toContain(t.consentRequired);

    await user.click(await screen.findByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: t.submit }));

    expect(
      await screen.findByText(t.confirmation.title, {}, { timeout: 3000 }),
    ).toBeTruthy();
    for (const fact of t.confirmation.facts)
      expect(screen.getByText(fact)).toBeTruthy();
  });

  it("cancel clears every answer", async () => {
    const user = renderWizard();
    const region = screen.getByLabelText(
      `${t.region.label}:`,
    ) as HTMLSelectElement;
    await user.selectOptions(region, "fes-meknes");
    await user.click(screen.getByRole("button", { name: t.next }));
    await user.click(await screen.findByRole("radio", { name: /تعليقات/ }));

    await user.click(screen.getByRole("button", { name: t.cancel }));

    expect(screen.getByRole("status").textContent).toContain(t.cancelled);
    const resetRegion = (await screen.findByLabelText(
      `${t.region.label}:`,
    )) as HTMLSelectElement;
    expect(resetRegion.value).toBe("");
  });
});
