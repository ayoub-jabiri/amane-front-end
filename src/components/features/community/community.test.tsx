import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CommunityFeed } from "@/components/features/community/CommunityFeed";
import { CommunityIntro } from "@/components/features/community/CommunityIntro";
import { CommunityThreadView } from "@/components/features/community/CommunityThread";
import { fr } from "@/messages/fr";

let search = "";
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(search),
  usePathname: () => "/fr/community",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const t = fr.community;
const fetchMock = vi.fn<typeof fetch>();
const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const calls = () => fetchMock.mock.calls.map(([url, init]) => ({ url: new URL(String(url), "http://local"), method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : undefined }));

const story = (id: number, overrides: Record<string, unknown> = {}) => ({
  id,
  category: "experience",
  title: `Histoire ${id}`,
  body: `Texte de l'histoire ${id}`,
  author_alias: null,
  status: "published",
  created_at: new Date(Date.now() - 3 * 3600_000).toISOString(),
  reactions_count: { heart: 2, strength: 0, hug: 1 },
  viewer_reactions: [] as string[],
  comments_count: 4,
  ...overrides,
});
const feed = (posts: unknown[], page = 1, lastPage = 1) => answer(200, { success: true, message: "OK", data: { posts, page, lastPage, total: posts.length } });

beforeEach(() => {
  search = "";
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("community feed", () => {
  it("shows the stories with an anonymous default alias and supportive reactions only", async () => {
    fetchMock.mockImplementation(async () => feed([story(1), story(2, { author_alias: "Nour", viewer_reactions: ["heart"] })]));
    render(<CommunityFeed t={t} closeLabel="Fermer" />);

    expect(await screen.findByText("Histoire 1")).toBeTruthy();
    expect(screen.getAllByText("Anonyme").length).toBeGreaterThan(0);
    expect(screen.getByText("Nour")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /Soutien/ })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: /Courage/ })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: /Solidarité/ })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /dislike|pouce/i })).toBeNull();

    const pressed = screen.getAllByRole("button", { name: /Soutien/ }).map((button) => button.getAttribute("aria-pressed"));
    expect(pressed).toEqual(["false", "true"]);
    expect(screen.getAllByRole("link", { name: /Messages \(4\)/ })[0].getAttribute("href")).toBe("/ar/community/1");
    expect(calls()[0].url.pathname).toBe("/api/backend/community/posts");
  });

  it("filters by category and sort, and searches after a short pause", async () => {
    fetchMock.mockImplementation(async () => feed([story(1)]));
    const user = userEvent.setup();
    render(<CommunityFeed t={t} closeLabel="Fermer" />);
    await screen.findByText("Histoire 1");

    await user.click(screen.getByRole("button", { name: "Conseil" }));
    await waitFor(() => expect(calls().at(-1)!.url.searchParams.get("category")).toBe("advice"));

    await user.click(screen.getByRole("button", { name: "Plus soutenus" }));
    await waitFor(() => expect(calls().at(-1)!.url.searchParams.get("sort")).toBe("popular"));

    await user.type(screen.getByLabelText("Rechercher des histoires"), "courage");
    await waitFor(() => expect(calls().at(-1)!.url.searchParams.get("q")).toBe("courage"), { timeout: 2000 });
    expect(calls().at(-1)!.url.searchParams.get("category")).toBe("advice");
  });

  it("loads more stories without duplicating the ones already shown", async () => {
    fetchMock.mockResolvedValueOnce(feed([story(1), story(2)], 1, 2));
    fetchMock.mockResolvedValueOnce(feed([story(2), story(3)], 2, 2));
    const user = userEvent.setup();
    render(<CommunityFeed t={t} closeLabel="Fermer" />);
    await screen.findByText("Histoire 1");

    await user.click(screen.getByRole("button", { name: "Voir plus" }));
    await screen.findByText("Histoire 3");
    expect(screen.getAllByRole("article")).toHaveLength(3);
    expect(calls()[1].url.searchParams.get("page")).toBe("2");
    expect(screen.queryByRole("button", { name: "Voir plus" })).toBeNull();
  });

  it("explains an empty feed and offers to share, and offers a retry on errors", async () => {
    fetchMock.mockResolvedValueOnce(feed([]));
    const user = userEvent.setup();
    const { unmount } = render(<CommunityFeed t={t} closeLabel="Fermer" />);
    expect(await screen.findByText(t.states.empty)).toBeTruthy();
    await user.click(within(screen.getByText(t.states.empty).closest("div")!).getByRole("button", { name: t.share }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    unmount();

    fetchMock.mockResolvedValueOnce(answer(503, { success: false, message: "down" }));
    fetchMock.mockResolvedValueOnce(feed([story(1)]));
    render(<CommunityFeed t={t} closeLabel="Fermer" />);
    await user.click(await screen.findByRole("button", { name: t.states.retry }));
    expect(await screen.findByText("Histoire 1")).toBeTruthy();
  });

  it("toggles a reaction at once, then settles on the server's counts", async () => {
    fetchMock.mockResolvedValueOnce(feed([story(1)]));
    let finish!: (value: Response) => void;
    fetchMock.mockReturnValueOnce(new Promise<Response>((resolve) => (finish = resolve)));
    const user = userEvent.setup();
    render(<CommunityFeed t={t} closeLabel="Fermer" />);

    const heart = await screen.findByRole("button", { name: /Soutien/ });
    expect(heart.textContent).toContain("2");
    await user.click(heart);

    expect(heart.getAttribute("aria-pressed")).toBe("true");
    expect(heart.textContent).toContain("3");
    expect(calls()[1]).toMatchObject({ method: "POST", body: { type: "heart" } });
    expect(calls()[1].url.pathname).toBe("/api/backend/community/posts/1/reactions");

    await act(async () => {
      finish(answer(200, { success: true, data: { reactions_count: { heart: 5, strength: 0, hug: 1 }, viewer_reactions: ["heart"] } }));
    });
    await waitFor(() => expect(heart.textContent).toContain("5"));
  });

  it("puts the reaction back when it cannot be saved", async () => {
    fetchMock.mockResolvedValueOnce(feed([story(1, { viewer_reactions: ["hug"] })]));
    fetchMock.mockResolvedValueOnce(answer(429, { success: false, message: "Too Many Attempts." }));
    const user = userEvent.setup();
    render(<CommunityFeed t={t} closeLabel="Fermer" />);

    const hug = await screen.findByRole("button", { name: /Solidarité/ });
    await user.click(hug);

    expect((await screen.findByRole("alert")).textContent).toBe(t.states.rateLimited);
    expect(hug.getAttribute("aria-pressed")).toBe("true");
    expect(hug.textContent).toContain("1");
  });

  it("flags a story after a confirmation, with an optional reason", async () => {
    fetchMock.mockResolvedValueOnce(feed([story(8)]));
    fetchMock.mockResolvedValueOnce(answer(200, { success: true, data: { status: "received" } }));
    const user = userEvent.setup();
    render(<CommunityFeed t={t} closeLabel="Fermer" />);

    await user.click(await screen.findByRole("button", { name: t.post.flag }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText(t.flagDialog.reason), "propos blessant");
    await user.click(within(dialog).getByRole("button", { name: t.flagDialog.confirm }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByText(t.post.flagged)).toBeTruthy();
    expect(calls()[1]).toMatchObject({ method: "POST", body: { type: "post", id: 8, reason: "propos blessant" } });
    expect(calls()[1].url.pathname).toBe("/api/backend/community/flag");
  });

  describe("composer", () => {
    const open = async () => {
      fetchMock.mockResolvedValueOnce(feed([]));
      const user = userEvent.setup();
      render(<CommunityFeed t={t} closeLabel="Fermer" />);
      await user.click(await screen.findByRole("button", { name: t.share }));
      return { user, dialog: screen.getByRole("dialog") };
    };

    it("opens from ?share=1, reminds not to share personal details, and waits for enough text", async () => {
      search = "share=1";
      fetchMock.mockResolvedValueOnce(feed([]));
      render(<CommunityFeed t={t} closeLabel="Fermer" />);
      const dialog = await screen.findByRole("dialog");

      expect(within(dialog).getByText(t.composer.reminder)).toBeTruthy();
      const submit = within(dialog).getByRole("button", { name: t.composer.submit }) as HTMLButtonElement;
      expect(submit.disabled).toBe(true);
      fireEvent.change(within(dialog).getByLabelText(t.composer.body), { target: { value: "Un début de" } });
      expect(submit.disabled).toBe(false);
    });

    it("sends the story with its category and nickname, then shows it", async () => {
      const { user, dialog } = await open();
      await user.click(within(dialog).getByRole("button", { name: "Conseil" }));
      await user.type(within(dialog).getByLabelText(t.composer.alias), "Nour");
      await user.type(within(dialog).getByLabelText(t.composer.titleField), "Mon conseil");
      await user.type(within(dialog).getByLabelText(t.composer.body), "Écrire m'a beaucoup aidée.");

      fetchMock.mockResolvedValueOnce(answer(201, { success: true, data: story(9, { category: "advice", title: "Mon conseil" }) }));
      fetchMock.mockResolvedValueOnce(feed([story(9, { category: "advice", title: "Mon conseil" })]));
      await user.click(within(dialog).getByRole("button", { name: t.composer.submit }));

      expect(await screen.findByText(t.composer.published)).toBeTruthy();
      expect(calls()[1]).toMatchObject({ method: "POST", body: { category: "advice", alias: "Nour", title: "Mon conseil", body: "Écrire m'a beaucoup aidée." } });
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(await screen.findByText("Mon conseil")).toBeTruthy();
    });

    it("says when the story waits for review (pre-moderation)", async () => {
      const { user, dialog } = await open();
      await user.type(within(dialog).getByLabelText(t.composer.body), "Une histoire assez longue.");
      fetchMock.mockResolvedValueOnce(answer(201, { success: true, data: story(9, { status: "pending" }) }));
      await user.click(within(dialog).getByRole("button", { name: t.composer.submit }));

      expect(await screen.findByText(t.composer.pending)).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledTimes(2); // no reload of the feed: the story is not public yet
    });

    it.each([
      [422, "contact-details", t.composer.errors.contact],
      [422, "The body field is required.", t.composer.errors.invalid],
      [429, "Too Many Attempts.", t.composer.errors.rateLimited],
      [503, "down", t.composer.errors.unavailable],
    ])("keeps the text and explains an HTTP %i (%s)", async (status, message, expected) => {
      const { user, dialog } = await open();
      await user.type(within(dialog).getByLabelText(t.composer.body), "Une histoire assez longue.");
      fetchMock.mockResolvedValueOnce(answer(status, { success: false, message }));
      await user.click(within(dialog).getByRole("button", { name: t.composer.submit }));

      expect((await within(dialog).findByRole("alert")).textContent).toBe(expected);
      expect((within(dialog).getByLabelText(t.composer.body) as HTMLTextAreaElement).value).toBe("Une histoire assez longue.");
    });
  });
});

describe("community thread", () => {
  const thread = {
    ...story(7),
    comments: [
      {
        id: 3,
        post_id: 7,
        parent_id: null,
        author_alias: "Une amie",
        body: "Courage à toi",
        created_at: new Date(Date.now() - 3600_000).toISOString(),
        replies: [{ id: 4, post_id: 7, parent_id: 3, author_alias: null, body: "Merci beaucoup", created_at: new Date(Date.now() - 1800_000).toISOString() }],
      },
    ],
    comments_count: 2,
  };
  const ok = (data: unknown) => answer(200, { success: true, data });

  it("shows the story, its messages and one level of replies", async () => {
    fetchMock.mockImplementation(async () => ok(thread));
    render(<CommunityThreadView id="7" t={t} closeLabel="Fermer" />);

    expect(await screen.findByText("Courage à toi")).toBeTruthy();
    expect(screen.getByText("Merci beaucoup")).toBeTruthy();
    expect(screen.getByText("Texte de l'histoire 7")).toBeTruthy();
    expect(screen.getByRole("heading", { name: `${t.thread.commentsTitle} (2)` })).toBeTruthy();
    // Replies cannot be replied to again.
    expect(screen.getAllByRole("button", { name: t.thread.reply })).toHaveLength(1);
    // Every message can be reported.
    expect(screen.getAllByRole("button", { name: t.post.flag })).toHaveLength(3);
    expect(calls()[0].url.pathname).toBe("/api/backend/community/posts/7");
  });

  it("sends a supportive message, and a reply to a message with its parent", async () => {
    fetchMock.mockImplementation(async () => ok(thread));
    const user = userEvent.setup();
    render(<CommunityThreadView id="7" t={t} closeLabel="Fermer" />);
    await screen.findByText("Courage à toi");

    fetchMock.mockResolvedValueOnce(answer(201, { success: true, data: { ...thread.comments[0], id: 5, parent_id: null, body: "Je pense à toi" } }));
    await user.type(screen.getByPlaceholderText(t.thread.placeholder), "Je pense à toi");
    await user.click(screen.getByRole("button", { name: t.thread.send }));
    expect(await screen.findByText(t.thread.sent)).toBeTruthy();
    expect(calls().at(-2)).toMatchObject({ method: "POST", body: { body: "Je pense à toi" } });
    expect(calls().at(-2)!.url.pathname).toBe("/api/backend/community/posts/7/comments");

    await user.click(screen.getByRole("button", { name: t.thread.reply }));
    expect(screen.getByText("Réponse à Une amie")).toBeTruthy();
    fetchMock.mockResolvedValueOnce(answer(201, { success: true, data: { ...thread.comments[0], id: 6, parent_id: 3 } }));
    await user.type(screen.getByPlaceholderText(t.thread.placeholder), "Merci à toi aussi");
    await user.click(screen.getByRole("button", { name: t.thread.send }));
    await waitFor(() => expect(calls().some((call) => call.body?.parent_id === 3)).toBe(true));
  });

  it("refuses contact details with a clear message and keeps the text", async () => {
    fetchMock.mockImplementation(async () => ok(thread));
    const user = userEvent.setup();
    render(<CommunityThreadView id="7" t={t} closeLabel="Fermer" />);
    await screen.findByText("Courage à toi");

    fetchMock.mockResolvedValueOnce(answer(422, { success: false, message: "contact-details" }));
    await user.type(screen.getByPlaceholderText(t.thread.placeholder), "Appelle-moi au 0612345678");
    await user.click(screen.getByRole("button", { name: t.thread.send }));

    expect((await screen.findByRole("alert")).textContent).toBe(t.composer.errors.contact);
    expect((screen.getByPlaceholderText(t.thread.placeholder) as HTMLTextAreaElement).value).toBe("Appelle-moi au 0612345678");
  });

  it("says when the story is no longer available", async () => {
    fetchMock.mockResolvedValue(answer(404, { success: false, message: "Not found" }));
    render(<CommunityThreadView id="7" t={t} closeLabel="Fermer" />);
    expect(await screen.findByText(t.thread.notFound)).toBeTruthy();
    expect(screen.getByRole("link", { name: t.thread.backToFeed }).getAttribute("href")).toBe("/ar/community");
  });
});

describe("quick exit on community pages", () => {
  it("shows the emergency numbers and leaves the site after Escape is pressed three times", () => {
    const replace = vi.fn();
    vi.stubGlobal("location", { ...window.location, replace });
    render(<CommunityIntro t={t} common={fr.common} />);

    expect(screen.getByRole("link", { name: t.emergency.call19 }).getAttribute("href")).toBe("tel:19");
    expect(screen.getByRole("link", { name: t.emergency.call177 }).getAttribute("href")).toBe("tel:177");
    expect(screen.getByRole("button", { name: new RegExp(fr.common.quickExit) })).toBeTruthy();

    for (let i = 0; i < 3; i++) fireEvent.keyDown(window, { key: "Escape" });
    expect(replace).toHaveBeenCalledWith("https://www.google.com");
  });
});
