import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as flagPOST } from "@/app/api/backend/community/flag/route";
import { POST as commentPOST } from "@/app/api/backend/community/posts/[id]/comments/route";
import { GET as threadGET } from "@/app/api/backend/community/posts/[id]/route";
import { POST as reactionPOST } from "@/app/api/backend/community/posts/[id]/reactions/route";
import { GET as feedGET, POST as postPOST } from "@/app/api/backend/community/posts/route";

const fetchMock = vi.fn<typeof fetch>();
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
const sentUrl = (i = 0) => new URL(String(fetchMock.mock.calls[i][0]));
const sentInit = (i = 0) => fetchMock.mock.calls[i][1]!;
const sentHeaders = (i = 0) => new Headers(sentInit(i).headers);
const sentBody = (i = 0) => JSON.parse(String(sentInit(i).body));

const VISITOR = { "x-forwarded-for": "203.0.113.9, 10.0.0.1" };
const noParams = { params: Promise.resolve({}) };
const withId = (id: string) => ({ params: Promise.resolve({ id }) });
const post = (path: string, body: unknown) =>
  new Request(`http://local${path}`, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", ...VISITOR } });

const storyFromBackend = {
  id: 7,
  category: "experience",
  title: "Un premier pas",
  body: "Je voulais partager ce que je vis.",
  author_alias: null,
  status: "published",
  created_at: "2026-12-04T10:00:00+00:00",
  reactions_count: { heart: 2, strength: 0, hug: 1 },
  viewer_reactions: ["heart"],
  comments_count: 1,
};

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("BACKEND_URL", "https://backend.test/api/v1");
  vi.stubEnv("BACKEND_PROXY_KEY", "proxy-secret");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("community feed route", () => {
  const get = (query = "") => feedGET(new Request(`http://local/x?${query}`, { headers: VISITOR }), noParams);

  it("forwards the filters and the visitor, returns the page, and is never cacheable", async () => {
    fetchMock.mockResolvedValue(
      json(200, { success: true, data: [storyFromBackend, { id: "broken" }], meta: { current_page: 2, last_page: 4, per_page: 10, total: 33 } }),
    );

    const res = await get("category=advice&sort=popular&q=courage&page=2&junk=1");
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    const { data } = await res.json();
    expect(data).toEqual({ posts: [storyFromBackend], page: 2, lastPage: 4, total: 33 });

    const url = sentUrl();
    expect(url.pathname).toBe("/api/v1/public/community/posts");
    expect(Object.fromEntries(url.searchParams)).toEqual({ per_page: "10", category: "advice", sort: "popular", q: "courage", page: "2" });
    expect(sentHeaders().get("X-Forwarded-For")).toBe("203.0.113.9");
    expect(sentHeaders().get("X-Amane-Proxy-Key")).toBe("proxy-secret");
    expect(sentHeaders().get("Authorization")).toBeNull();
  });

  it("ignores invalid filters instead of failing", async () => {
    fetchMock.mockResolvedValue(json(200, { data: [], meta: { current_page: 1, last_page: 1, per_page: 10, total: 0 } }));
    expect((await get("category=rant&sort=hot&page=abc")).status).toBe(200);
    expect([...sentUrl().searchParams.keys()]).toEqual(["per_page"]);
  });

  it("keeps 429 with Retry-After and hides other backend failures", async () => {
    fetchMock.mockResolvedValueOnce(json(429, { message: "Too Many Attempts." }, { "Retry-After": "30" }));
    const limited = await get();
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("30");

    fetchMock.mockResolvedValueOnce(json(500, { message: "SQLSTATE[08006] author_key" }));
    const broken = await get();
    expect(broken.status).toBe(502);
    expect(await broken.text()).not.toContain("SQLSTATE");
  });
});

describe("community story route", () => {
  it("returns the story with its thread, forwarding the visitor so viewer_reactions is theirs", async () => {
    const thread = { ...storyFromBackend, comments: [{ id: 3, post_id: 7, parent_id: null, author_alias: null, body: "Courage", created_at: "2026-12-04T11:00:00+00:00", replies: [] }] };
    fetchMock.mockResolvedValue(json(200, { success: true, data: thread }));

    const res = await threadGET(new Request("http://local/x", { headers: VISITOR }), withId("7"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect((await res.json()).data).toEqual(thread);
    expect(sentUrl().pathname).toBe("/api/v1/public/community/posts/7");
    expect(sentHeaders().get("X-Forwarded-For")).toBe("203.0.113.9");
  });

  it("answers 404 for a story that is gone and 422 for a bad id", async () => {
    fetchMock.mockResolvedValue(json(404, { message: "Post not found." }));
    expect((await threadGET(new Request("http://local/x"), withId("9"))).status).toBe(404);

    fetchMock.mockClear();
    expect((await threadGET(new Request("http://local/x"), withId("7/../admin"))).status).toBe(422);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("community write routes", () => {
  it("creates a story: trims, drops empty optional fields, only sends the declared fields", async () => {
    fetchMock.mockResolvedValue(json(201, { success: true, data: storyFromBackend }));

    const res = await postPOST(
      post("/x", { category: "experience", alias: "  ", title: " Un premier pas ", body: "  Je voulais partager ce que je vis.  ", author_key: "x", status: "published" }),
      noParams,
    );

    expect(res.status).toBe(201);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(sentUrl().pathname).toBe("/api/v1/public/community/posts");
    expect(sentInit().method).toBe("POST");
    expect(sentBody()).toEqual({ category: "experience", title: "Un premier pas", body: "Je voulais partager ce que je vis." });
    expect(sentHeaders().get("X-Forwarded-For")).toBe("203.0.113.9");
  });

  it("validates a story before calling the backend", async () => {
    for (const body of [{}, { category: "rant", body: "Un texte assez long" }, { category: "advice", body: "court" }, { category: "advice", body: "a".repeat(3001) }]) {
      expect((await postPOST(post("/x", body), noParams)).status).toBe(422);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes the contact-details refusal on so the form can explain it", async () => {
    fetchMock.mockResolvedValue(json(422, { message: "contact-details", errors: { body: ["contact-details"] } }));
    const res = await postPOST(post("/x", { category: "advice", body: "Appelle-moi au 0612345678" }), noParams);
    expect(res.status).toBe(422);
    expect((await res.json()).message).toBe("contact-details");
  });

  it("adds a comment or a reply to the story in the URL", async () => {
    fetchMock.mockResolvedValue(json(201, { data: { id: 5, post_id: 7, parent_id: 3, author_alias: null, body: "Merci", created_at: "2026-12-04T12:00:00+00:00" } }));
    const res = await commentPOST(post("/x", { body: " Merci ", parent_id: 3, alias: "" }), withId("7"));

    expect(res.status).toBe(201);
    expect(sentUrl().pathname).toBe("/api/v1/public/community/posts/7/comments");
    expect(sentBody()).toEqual({ body: "Merci", parent_id: 3 });
    expect((await commentPOST(post("/x", { body: "x" }), withId("7"))).status).toBe(422);
    expect((await commentPOST(post("/x", { body: "Merci" }), withId("abc"))).status).toBe(422);
  });

  it("toggles only supportive reactions", async () => {
    fetchMock.mockResolvedValue(json(200, { data: { reactions_count: { heart: 3, strength: 0, hug: 1 }, viewer_reactions: ["heart", "hug"] } }));
    const res = await reactionPOST(post("/x", { type: "hug" }), withId("7"));

    expect(res.status).toBe(200);
    expect((await res.json()).data.viewer_reactions).toEqual(["heart", "hug"]);
    expect(sentUrl().pathname).toBe("/api/v1/public/community/posts/7/reactions");
    expect(sentBody()).toEqual({ type: "hug" });
    expect(sentHeaders().get("X-Forwarded-For")).toBe("203.0.113.9");

    for (const type of ["dislike", "like", ""]) {
      expect((await reactionPOST(post("/x", { type }), withId("7"))).status).toBe(422);
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("flags a story or a comment, and reports content that no longer exists as 404", async () => {
    fetchMock.mockResolvedValueOnce(json(200, { data: { status: "received" } }));
    const res = await flagPOST(post("/x", { type: "comment", id: 3, reason: " hors sujet " }), noParams);
    expect((await res.json()).data).toEqual({ status: "received" });
    expect(sentUrl().pathname).toBe("/api/v1/public/community/flag");
    expect(sentBody()).toEqual({ type: "comment", id: 3, reason: "hors sujet" });

    fetchMock.mockResolvedValueOnce(json(404, { message: "Content not found." }));
    expect((await flagPOST(post("/x", { type: "post", id: 99 }), noParams)).status).toBe(404);

    expect((await flagPOST(post("/x", { type: "user", id: 1 }), noParams)).status).toBe(422);
    expect((await flagPOST(post("/x", { type: "post" }), noParams)).status).toBe(422);
  });
});
