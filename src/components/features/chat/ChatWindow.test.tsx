import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ChatWindow } from "@/components/features/chat/ChatWindow";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { ApiError } from "@/lib/api/client";
import { en } from "@/messages/en";
import type { ChatMessage, Locale, SupportService } from "@/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/en/chat",
}));

const sendMessage = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/chat", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/chat")>()),
  sendMessage,
}));

const t = en.chat;

const helpline: SupportService = {
  id: "svc-unfm",
  name: "Kolna Maak — UNFM",
  type: "listening_center",
  serviceLabel: "Listening & guidance",
  scope: "national",
  region: "",
  city: "",
  description: "",
  action: { kind: "call", phone: "8350" },
  sourceType: "official_source",
  source: { label: "UNFM", reference: "km.unfm.ma" },
  verified: false,
};

function reply(content: string): ChatMessage {
  return { id: Math.random().toString(36), role: "assistant", content };
}

function renderChat(locale: Locale = "en") {
  render(
    <LocaleProvider locale={locale} messages={{ states: en.states }}>
      <ChatWindow helplines={[helpline]} t={t} servicesT={en.services} />
    </LocaleProvider>,
  );
  return userEvent.setup();
}

const log = () => screen.getByRole("log");
const bubbles = () => within(log()).queryAllByRole("listitem");
const input = () => screen.getByRole("textbox", { name: t.inputLabel });

afterEach(() => {
  sendMessage.mockReset();
});

beforeAll(() => {
  // jsdom doesn't implement element scrolling.
  Element.prototype.scrollTo = () => {};
});

describe("ChatWindow", () => {
  it("opens with no messages and shows the empty state, starters and helpline", () => {
    renderChat();
    expect(bubbles()).toHaveLength(0);
    expect(screen.getByText(t.emptyTitle)).toBeTruthy();
    for (const starter of t.starters) expect(screen.getByRole("button", { name: starter })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Kolna Maak — UNFM: 8350/ }).getAttribute("href")).toBe("tel:8350");
    expect(screen.queryByRole("button", { name: t.newConversation })).toBeNull();
  });

  it("shows the answer-accuracy notice only in Amazigh", () => {
    renderChat();
    expect(screen.queryByText(t.languageNotice)).toBeNull();
    renderChat("zgh");
    expect(screen.getByText(t.languageNotice)).toBeTruthy();
  });

  it("sends with Enter, shows the user then the assistant bubble, and refocuses the input", async () => {
    sendMessage.mockResolvedValue(reply("Here is some information."));
    const user = renderChat();

    await user.type(input(), "First line{Shift>}{Enter}{/Shift}second line");
    expect(sendMessage).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");

    expect(sendMessage).toHaveBeenCalledWith("First line\nsecond line", "en", expect.objectContaining({ signal: expect.any(AbortSignal) }));
    await screen.findByText("Here is some information.");
    const [question, answer] = bubbles();
    expect(question.textContent).toContain("First line\nsecond line");
    expect(answer.textContent).toContain(t.assistant);
    expect(screen.queryByText(t.emptyTitle)).toBeNull();
    expect(screen.queryByRole("button", { name: t.starters[0] })).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(input()));
  });

  it("renders answers as plain text with dir=auto", async () => {
    sendMessage.mockResolvedValue(reply('<img src=x onerror="alert(1)">\n- point'));
    const user = renderChat();
    await user.click(screen.getByRole("button", { name: t.starters[0] }));

    const text = await screen.findByText(/onerror/);
    expect(text.getAttribute("dir")).toBe("auto");
    expect(text.textContent).toBe('<img src=x onerror="alert(1)">\n- point');
    expect(log().querySelector("img")).toBeNull();
  });

  it("shows a connection error and retries without duplicating the user bubble", async () => {
    sendMessage.mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce(reply("Back online."));
    const user = renderChat();
    await user.type(input(), "Are you there?{Enter}");

    expect((await screen.findByRole("alert")).textContent).toBe(t.errors.network);
    expect(bubbles()).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: t.retry }));
    await screen.findByText("Back online.");
    expect(sendMessage).toHaveBeenCalledTimes(2);
    expect(sendMessage.mock.calls[1][0]).toBe("Are you there?");
    expect(screen.getAllByText("Are you there?")).toHaveLength(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("starts a new conversation that clears messages and errors", async () => {
    sendMessage.mockResolvedValueOnce(reply("An answer.")).mockRejectedValueOnce(new ApiError("Server Error", 500));
    const user = renderChat();
    await user.type(input(), "Question one{Enter}");
    await screen.findByText("An answer.");
    await user.type(input(), "Question two{Enter}");
    expect((await screen.findByRole("alert")).textContent).toBe(t.errors.generic);

    await user.click(screen.getByRole("button", { name: t.newConversation }));
    expect(bubbles()).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText(t.emptyTitle)).toBeTruthy();
  });

  it("blocks sending during a 429 cooldown and shows the remaining seconds", async () => {
    sendMessage.mockRejectedValueOnce(new ApiError("Too Many Attempts.", 429, 1)).mockResolvedValueOnce(reply("OK now."));
    const user = renderChat();
    await user.type(input(), "Hello{Enter}");

    expect((await screen.findByRole("alert")).textContent).toBe(t.errors.rateLimited);
    expect(screen.getByText("You can send again in 1 s.")).toBeTruthy();
    const retry = screen.getByRole("button", { name: t.retry }) as HTMLButtonElement;
    expect(retry.disabled).toBe(true);
    await user.type(input(), "Again");
    expect((screen.getByRole("button", { name: t.send }) as HTMLButtonElement).disabled).toBe(true);

    await waitFor(() => expect(retry.disabled).toBe(false), { timeout: 2500 });
    await user.click(retry);
    await screen.findByText("OK now.");
  });

  it("explains a 503 and points to the services page", async () => {
    sendMessage.mockRejectedValueOnce(new ApiError("Unavailable", 503));
    const user = renderChat();
    await user.type(input(), "Hello{Enter}");

    expect((await screen.findByRole("alert")).textContent).toBe(t.errors.unavailable);
    expect(screen.getByRole("link", { name: t.servicesLink }).getAttribute("href")).toBe("/en/services");
  });
});
