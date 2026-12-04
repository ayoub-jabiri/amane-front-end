import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ChatWindow } from "@/components/features/chat/ChatWindow";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { installFakeMicrophone, removeFakeMicrophone } from "@/hooks/fakeMediaRecorder";
import { ApiError } from "@/lib/api/client";
import { en } from "@/messages/en";
import { fr } from "@/messages/fr";
import type { Messages } from "@/lib/i18n";
import type { ChatMessage, Locale, SupportService } from "@/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/en/chat",
}));

const sendMessage = vi.hoisted(() => vi.fn());
const transcribe = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/chat", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/chat")>()),
  sendMessage,
  transcribe,
}));

const t = en.chat;

const helpline: SupportService = {
  id: "dir-national-police",
  name: "Police — national emergency number",
  type: "police",
  serviceLabel: "National Security",
  scope: "national",
  region: "",
  city: "",
  description: "",
  action: { kind: "call", phone: "19" },
  sourceType: "official_source",
  source: { label: "Projet Aïcha", reference: "Projet Aïcha" },
  verified: true,
};

function reply(content: string): ChatMessage {
  return { id: Math.random().toString(36), role: "assistant", content };
}

function renderChat(locale: Locale = "en", messages: Messages = en) {
  render(
    <LocaleProvider locale={locale} messages={{ states: messages.states }}>
      <ChatWindow helplines={[helpline]} t={messages.chat} servicesT={messages.services} />
    </LocaleProvider>,
  );
  return userEvent.setup();
}

const log = () => screen.getByRole("log");
const bubbles = () => within(log()).queryAllByRole("listitem");
const input = () => screen.getByRole("textbox", { name: t.inputLabel });

afterEach(() => {
  sendMessage.mockReset();
  transcribe.mockReset();
  removeFakeMicrophone();
  vi.restoreAllMocks();
});

beforeAll(() => {
  // jsdom doesn't implement element scrolling.
  Element.prototype.scrollTo = () => {};
});

describe("ChatWindow location sharing", () => {
  const share = () => screen.getByRole("button", { name: t.location.share });

  function stubGeolocation(getCurrentPosition: (success: PositionCallback, failure: PositionErrorCallback) => void) {
    Object.defineProperty(navigator, "geolocation", { value: { getCurrentPosition }, configurable: true });
  }

  afterEach(() => {
    Reflect.deleteProperty(navigator, "geolocation");
  });

  it("hides the switch where the browser has no geolocation", () => {
    renderChat();
    expect(screen.queryByRole("button", { name: t.location.share })).toBeNull();
  });

  it("never asks for the position unless the visitor opts in, and sends none by default", async () => {
    const getCurrentPosition = vi.fn();
    stubGeolocation(getCurrentPosition);
    sendMessage.mockResolvedValue(reply("Answer."));
    const user = renderChat();

    await user.type(input(), "Hello{Enter}");

    expect(getCurrentPosition).not.toHaveBeenCalled();
    expect(sendMessage).toHaveBeenCalledWith("Hello", "en", expect.objectContaining({ location: null }));
  });

  it("sends the shared position with the next messages until the visitor stops sharing", async () => {
    stubGeolocation((success) =>
      success({ coords: { latitude: 32.88, longitude: -6.9 } } as GeolocationPosition),
    );
    sendMessage.mockResolvedValue(reply("Answer."));
    const user = renderChat();

    await user.click(share());
    expect(screen.getByText(t.location.shared)).toBeTruthy();
    await user.type(input(), "First{Enter}");
    expect(sendMessage).toHaveBeenLastCalledWith(
      "First",
      "en",
      expect.objectContaining({ location: { latitude: 32.88, longitude: -6.9 } }),
    );

    await screen.findByText("Answer.");
    await user.click(screen.getByRole("button", { name: t.location.stop }));
    await user.type(input(), "Second{Enter}");
    expect(sendMessage).toHaveBeenLastCalledWith("Second", "en", expect.objectContaining({ location: null }));
  });

  it("explains a refused permission and keeps the chat usable", async () => {
    stubGeolocation((_, failure) =>
      failure({ code: 1, PERMISSION_DENIED: 1, message: "denied" } as GeolocationPositionError),
    );
    sendMessage.mockResolvedValue(reply("Answer."));
    const user = renderChat();

    await user.click(share());
    expect((await screen.findByRole("alert")).textContent).toBe(t.location.errors.denied);

    await user.type(input(), "Hello{Enter}");
    expect(sendMessage).toHaveBeenCalledWith("Hello", "en", expect.objectContaining({ location: null }));
  });
});

describe("ChatWindow conversation history", () => {
  it("sends no history with the first message, then the last four turns, and starts over on 'New conversation'", async () => {
    sendMessage
      .mockResolvedValueOnce(reply("A1"))
      .mockResolvedValueOnce(reply("A2"))
      .mockResolvedValueOnce(reply("A3"))
      .mockResolvedValueOnce(reply("A4"))
      .mockResolvedValueOnce(reply("A5"));
    const user = renderChat();
    const history = (call: number) => sendMessage.mock.calls[call][2].history;

    await user.type(input(), "m1{Enter}");
    await screen.findByText("A1");
    expect(history(0)).toEqual([]);

    await user.type(input(), "m2{Enter}");
    await screen.findByText("A2");
    expect(history(1)).toEqual([
      { role: "user", content: "m1" },
      { role: "assistant", content: "A1" },
    ]);

    await user.type(input(), "m3{Enter}");
    await screen.findByText("A3");
    expect(history(2)).toEqual([
      { role: "user", content: "m1" },
      { role: "assistant", content: "A1" },
      { role: "user", content: "m2" },
      { role: "assistant", content: "A2" },
    ]);

    // Only the last four turns are sent.
    await user.type(input(), "m4{Enter}");
    await screen.findByText("A4");
    expect(history(3)).toEqual([
      { role: "user", content: "m2" },
      { role: "assistant", content: "A2" },
      { role: "user", content: "m3" },
      { role: "assistant", content: "A3" },
    ]);

    await user.click(screen.getByRole("button", { name: t.newConversation }));
    await user.type(input(), "fresh{Enter}");
    await screen.findByText("A5");
    expect(history(4)).toEqual([]);
  });

  it("keeps a failed message out of its own history when it is retried, and never sends error banners", async () => {
    sendMessage
      .mockResolvedValueOnce(reply("A1"))
      .mockRejectedValueOnce(new ApiError("Server Error", 500))
      .mockResolvedValueOnce(reply("A2"));
    const user = renderChat();

    await user.type(input(), "m1{Enter}");
    await screen.findByText("A1");
    await user.type(input(), "m2{Enter}");
    await user.click(await screen.findByRole("button", { name: t.retry }));
    await screen.findByText("A2");

    const expected = [
      { role: "user", content: "m1" },
      { role: "assistant", content: "A1" },
    ];
    expect(sendMessage.mock.calls[1][2].history).toEqual(expected);
    expect(sendMessage.mock.calls[2][0]).toBe("m2");
    expect(sendMessage.mock.calls[2][2].history).toEqual(expected);
  });
});

describe("ChatWindow", () => {
  it("opens with no messages and shows the empty state, starters and helpline", () => {
    renderChat();
    expect(bubbles()).toHaveLength(0);
    expect(screen.getByText(t.emptyTitle)).toBeTruthy();
    for (const starter of t.starters) expect(screen.getByRole("button", { name: starter })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Police — national emergency number: 19/ }).getAttribute("href")).toBe("tel:19");
    expect(screen.queryByRole("button", { name: t.newConversation })).toBeNull();
  });

  it("shows the answer-accuracy notice only in Amazigh", () => {
    renderChat();
    expect(screen.queryByText(t.languageNotice)).toBeNull();
    renderChat("zgh");
    expect(screen.getByText(t.languageNotice)).toBeTruthy();
  });

  it("renders the answer's line breaks with CSS, as one text node, without <br> or HTML", async () => {
    const answer = "Salam, 19 = Lbulis\n\n1. Chahada n udbib\n2. Chikaya dar Lwakil n Ugllid";
    sendMessage.mockResolvedValue(reply(answer));
    const user = renderChat();

    await user.type(input(), "Salam{Enter}");
    await screen.findByText((_, element) => element?.tagName === "P" && element.textContent === answer);

    const paragraph = within(log()).getByText((_, element) => element?.tagName === "P" && element.textContent === answer);
    expect(paragraph.className).toContain("whitespace-pre-wrap");
    expect(paragraph.childNodes).toHaveLength(1);
    expect(log().querySelector("br")).toBeNull();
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

describe("ChatWindow voice messages", () => {
  /** Records for two (mocked) seconds, then stops. */
  async function recordVoice(user: ReturnType<typeof userEvent.setup>, voice = t.voice) {
    let now = 0;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    await user.click(screen.getByRole("button", { name: voice.start }));
    const stop = await screen.findByRole("button", { name: voice.stop });
    expect(screen.getByText(voice.privacy)).toBeTruthy();
    now = 2_000;
    await user.click(stop);
  }

  it("hides the microphone where recording is unsupported", () => {
    renderChat();
    expect(screen.queryByRole("button", { name: t.voice.start })).toBeNull();
  });

  it("puts the transcript in the input without sending it", async () => {
    const { track } = installFakeMicrophone();
    transcribe.mockResolvedValue("How do I file a complaint?");
    const user = renderChat();
    await user.type(input(), "Hello.");
    await recordVoice(user);

    await waitFor(() => expect((input() as HTMLTextAreaElement).value).toBe("Hello. How do I file a complaint?"));
    expect(transcribe).toHaveBeenCalledWith(expect.any(Blob), expect.objectContaining({ locale: "en" }));
    expect(track.stop).toHaveBeenCalled();
    expect(sendMessage).not.toHaveBeenCalled();
    expect(bubbles()).toHaveLength(0);
    expect(screen.getByText(t.voice.ready)).toBeTruthy();
  });

  it("shows localized voice errors", async () => {
    installFakeMicrophone();
    transcribe.mockRejectedValue(new ApiError("Too Many Attempts.", 429));
    const user = renderChat("fr", fr);
    await recordVoice(user, fr.chat.voice);
    expect((await screen.findByRole("alert")).textContent).toBe(fr.chat.voice.errors.rateLimited);
    expect(transcribe).toHaveBeenCalledWith(expect.any(Blob), expect.objectContaining({ locale: "fr" }));
  });
});
