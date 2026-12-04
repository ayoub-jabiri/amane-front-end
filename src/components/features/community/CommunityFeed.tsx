"use client";

import { Clock, Heart, PenLine } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PostCard } from "@/components/features/community/PostCard";
import { Composer } from "@/components/features/community/Composer";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { PillFilter } from "@/components/ui/PillFilter";
import { ViewToggle } from "@/components/ui/ViewToggle";
import { ApiError } from "@/lib/api/client";
import { getFeed } from "@/lib/api/community";
import { communityCategories, type CommunityCategory, type CommunityPost, type CommunitySort } from "@/lib/schemas/community";
import type { Messages } from "@/lib/i18n";

const SEARCH_DEBOUNCE_MS = 350;

interface Loaded {
  key: string;
  posts: CommunityPost[];
  page: number;
  lastPage: number;
  error?: ApiError;
}

interface CommunityFeedProps {
  t: Messages["community"];
  closeLabel: string;
}

/** The feed of shared stories: filters, sorting, search, "load more", and the composer (also opened by `?share=1`). */
export function CommunityFeed({ t, closeLabel }: CommunityFeedProps) {
  const shareRequested = useSearchParams().get("share") === "1";
  const [category, setCategory] = useState<CommunityCategory | "all">("all");
  const [sort, setSort] = useState<CommunitySort>("recent");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [version, setVersion] = useState(0);
  const [composerOpen, setComposerOpen] = useState(shareRequested);
  const [notice, setNotice] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);

  const key = `${category}|${sort}|${q}|${version}`;

  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    getFeed({ category, sort, q, page: 1 }, controller.signal)
      .then((feed) => setLoaded({ key, posts: feed.posts, page: feed.page, lastPage: feed.lastPage }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoaded({ key, posts: [], page: 1, lastPage: 1, error: error instanceof ApiError ? error : new ApiError("error", 0) });
      });
    return () => controller.abort();
    // `key` stands for category, sort, q and version.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loading = loaded?.key !== key;
  const posts = loaded?.posts ?? [];
  const hasMore = Boolean(loaded && !loaded.error && loaded.page < loaded.lastPage);

  async function loadMore() {
    if (!loaded || loadingMore) return;
    setLoadingMore(true);
    setMoreFailed(false);
    try {
      const feed = await getFeed({ category, sort, q, page: loaded.page + 1 });
      setLoaded((current) => {
        if (!current || current.key !== loaded.key) return current;
        const known = new Set(current.posts.map((post) => post.id));
        return { ...current, posts: [...current.posts, ...feed.posts.filter((post) => !known.has(post.id))], page: feed.page, lastPage: feed.lastPage };
      });
    } catch {
      setMoreFailed(true);
    } finally {
      setLoadingMore(false);
    }
  }

  function updatePost(next: CommunityPost) {
    setLoaded((current) => current && { ...current, posts: current.posts.map((post) => (post.id === next.id ? next : post)) });
  }

  function posted(_post: CommunityPost, visible: boolean) {
    setComposerOpen(false);
    setNotice(visible ? t.composer.published : t.composer.pending);
    if (visible) {
      setCategory("all");
      setSort("recent");
      setSearch("");
      setQ("");
      setVersion((value) => value + 1);
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <PillFilter
          label={t.categoriesLabel}
          value={category}
          onChange={(value) => setCategory(value as CommunityCategory | "all")}
          options={[
            { value: "all", label: t.categories.all },
            ...communityCategories.map((value) => ({ value, label: t.categories[value] })),
          ]}
          className="lg:flex-1"
        />
        <Button size="lg" leftIcon={<PenLine aria-hidden="true" size={18} />} onClick={() => setComposerOpen(true)} className="shrink-0">
          {t.share}
        </Button>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          id="community-search"
          type="search"
          label={t.search.label}
          placeholder={t.search.placeholder}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="flex-1"
          dir="auto"
        />
        <ViewToggle
          label={t.sort.label}
          value={sort}
          onChange={setSort}
          options={[
            { value: "recent", label: t.sort.recent, icon: Clock },
            { value: "popular", label: t.sort.popular, icon: Heart },
          ]}
        />
      </div>

      {notice ? (
        <p role="status" className="mt-5 rounded-card bg-peach p-4 text-sm font-bold text-navy">
          {notice}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col gap-5" aria-busy={loading}>
        {loaded?.error ? (
          <EmptyState
            title={t.states.error}
            action={
              <Button variant="outline" size="sm" onClick={() => setVersion((value) => value + 1)}>
                {t.states.retry}
              </Button>
            }
          />
        ) : null}

        {!loaded ? (
          <p role="status" className="py-10 text-center text-sm text-muted">
            {t.states.loading}
          </p>
        ) : null}

        {loaded && !loaded.error && posts.length === 0 && !loading ? (
          <EmptyState
            title={t.states.empty}
            action={
              <Button size="sm" onClick={() => setComposerOpen(true)}>
                {t.share}
              </Button>
            }
          />
        ) : null}

        <div className={loading && loaded ? "flex flex-col gap-5 opacity-60 transition-opacity" : "flex flex-col gap-5"}>
          {posts.map((post) => (
            <PostCard key={post.id} post={post} t={t} closeLabel={closeLabel} onChange={updatePost} />
          ))}
        </div>

        {hasMore ? (
          <div className="flex flex-col items-center gap-2">
            <Button variant="outline" disabled={loadingMore} onClick={loadMore}>
              {loadingMore ? t.states.loading : t.states.loadMore}
            </Button>
            {moreFailed ? (
              <p role="alert" className="text-sm text-navy">
                {t.states.error}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {composerOpen ? <Composer t={t} closeLabel={closeLabel} onClose={() => setComposerOpen(false)} onPosted={posted} /> : null}
    </div>
  );
}
