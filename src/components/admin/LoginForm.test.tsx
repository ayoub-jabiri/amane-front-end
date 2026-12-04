import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminI18nProvider } from "@/components/admin/AdminI18n";
import { LoginForm } from "@/components/admin/LoginForm";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const fetchMock = vi.fn<typeof fetch>();
const answer = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function setup() {
  render(
    <AdminI18nProvider>
      <LoginForm />
    </AdminI18nProvider>,
  );
  return userEvent.setup();
}

async function fill(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Téléphone"), "+212600009999");
  await user.type(screen.getByLabelText("Mot de passe"), "Admin@Himaya2026!");
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  window.localStorage.clear();
});

afterEach(() => {
  fetchMock.mockReset();
  replace.mockReset();
  vi.unstubAllGlobals();
});

describe("admin login form", () => {
  it("posts the credentials to the same-origin proxy and goes to the dashboard", async () => {
    fetchMock.mockResolvedValue(answer(200, { success: true, data: { user: {} } }));
    const user = setup();
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Se connecter" }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/admin"));
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/login", expect.objectContaining({ method: "POST", credentials: "same-origin" }));
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ phone: "+212600009999", password: "Admin@Himaya2026!" });
  });

  it("keeps the submit button disabled until both fields are filled", async () => {
    const user = setup();
    const submit = screen.getByRole("button", { name: "Se connecter" });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    await user.type(screen.getByLabelText("Téléphone"), "+2126");
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    await user.type(screen.getByLabelText("Mot de passe"), "x");
    expect((submit as HTMLButtonElement).disabled).toBe(false);
  });

  it.each([
    [422, "Téléphone ou mot de passe incorrect."],
    [403, "Ce compte n'a pas les droits d'administration."],
    [429, "Trop de tentatives. Patientez une minute."],
    [503, "Le service est momentanément indisponible."],
  ])("shows a clear message for HTTP %i", async (status, message) => {
    fetchMock.mockResolvedValue(answer(status, { success: false }));
    const user = setup();
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Se connecter" }));

    expect((await screen.findByRole("alert")).textContent).toBe(message);
    expect(replace).not.toHaveBeenCalled();
    expect((screen.getByRole("button", { name: "Se connecter" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("shows the unavailable message when the network fails, and can switch to Arabic", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const user = setup();
    await fill(user);
    await user.click(screen.getByRole("button", { name: "Se connecter" }));
    expect((await screen.findByRole("alert")).textContent).toContain("momentanément indisponible");

    await user.click(screen.getByRole("button", { name: "العربية" }));
    expect(await screen.findByRole("heading", { name: "فضاء المسؤول" })).toBeTruthy();
    expect(document.documentElement.dir).toBe("rtl");
  });
});
