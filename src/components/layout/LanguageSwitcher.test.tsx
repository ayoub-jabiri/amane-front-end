import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Logo } from "@/components/layout/Logo";
import type { Locale } from "@/types";
import { en } from "@/messages/en";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => window.location.pathname,
}));

function renderSwitcher(locale: Locale, url: string) {
  window.history.replaceState(null, "", url);
  render(
    <LocaleProvider locale={locale} messages={{ states: en.states }}>
      <LanguageSwitcher label="Language" />
    </LocaleProvider>,
  );
  return userEvent.setup();
}

afterEach(() => {
  router.push.mockClear();
  document.cookie = "amane-locale=; path=/; max-age=0";
});

describe("LanguageSwitcher", () => {
  it("opens the same page in the chosen language, keeping query and hash", async () => {
    const user = renderSwitcher("en", "/en/map?view=list#filters");
    const trigger = screen.getByRole("button", { name: /Language/ });
    expect(trigger.textContent).toContain("English");

    await user.click(trigger);
    const french = screen.getByRole("link", { name: "Français" });
    expect(french.getAttribute("href")).toBe("/fr/map");
    expect(french.getAttribute("lang")).toBe("fr");
    expect(screen.getByRole("link", { name: "English" }).getAttribute("aria-current")).toBe("true");

    await user.click(french);
    expect(router.push).toHaveBeenCalledWith("/fr/map?view=list#filters", { scroll: false });
    expect(document.cookie).toContain("amane-locale=fr");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("shows every language by its own name and marks Arabic as RTL", async () => {
    const user = renderSwitcher("fr", "/fr");
    await user.click(screen.getByRole("button", { name: /Language/ }));
    const arabic = screen.getByRole("link", { name: "العربية" });
    expect(arabic.getAttribute("dir")).toBe("rtl");
    expect(arabic.getAttribute("href")).toBe("/ar");
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["العربية", "English", "Français"]);
  });

  it("does nothing but close when the current language is chosen", async () => {
    const user = renderSwitcher("ar", "/ar/rights");
    await user.click(screen.getByRole("button", { name: /Language/ }));
    await user.click(screen.getByRole("link", { name: "العربية" }));
    expect(router.push).not.toHaveBeenCalled();
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = renderSwitcher("en", "/en");
    const trigger = screen.getByRole("button", { name: /Language/ });
    await user.click(trigger);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);
  });
});

describe("Logo", () => {
  it.each([
    ["ar", "rtl-logo"],
    ["en", "ltr-logo"],
    ["fr", "ltr-logo"],
  ] as const)("uses the %s artwork for its direction", (locale, file) => {
    render(<Logo locale={locale} alt="Amane" />);
    expect(screen.getByRole("img", { name: "Amane" }).getAttribute("src")).toContain(file);
  });
});
