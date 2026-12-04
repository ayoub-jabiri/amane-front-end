"use client";

import { ArrowRight, CornerDownRight } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { Link } from "@/components/i18n/navigation";
import { FlagButton } from "@/components/features/community/FlagButton";
import { PostCard } from "@/components/features/community/PostCard";
import { fill, relativeTime, writeErrorKind } from "@/components/features/community/format";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ApiError } from "@/lib/api/client";
import { createComment, getThread } from "@/lib/api/community";
import { COMMUNITY_LIMITS, type CommunityPost, type CommunityThread } from "@/lib/schemas/community";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface Loaded {
  key: string;
  thread: CommunityThread | null;
  error?: ApiError;
}

interface Comment {
  id: number;
  author_alias: string | null;
  body: string;
  created_at: string;
}

const fieldClass =
  "w-full rounded-2xl border border-border bg-white px-4 text-[0.9375rem] text-navy placeholder:text-muted transition-[border-color,box-shadow] " +
  "hover:border-navy/40 focus:border-navy focus:ring-2 focus:ring-navy/15 focus:outline-none";

function CommentItem({
  comment,
  t,
  closeLabel,
  onReply,
}: {
  comment: Comment;
  t: Messages["community"];
  closeLabel: string;
  onReply?: () => void;
}) {
  const locale = useLocale();
  return (
    <div className="rounded-2xl bg-white p-4">
      <p className="flex flex-wrap items-center gap-x-2 text-sm">
        <span className="font-bold text-navy" dir="auto">
          {comment.author_alias || t.post.anonymous}
        </span>
        <span aria-hidden="true" className="text-muted">
          ·
        </span>
        <time dateTime={comment.created_at} className="text-muted">
          {relativeTime(comment.created_at, locale)}
        </time>
      </p>
      <p className="mt-2 text-[0.9375rem] leading-8 break-words whitespace-pre-line text-navy" dir="auto">
        {comment.body}
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-1">
        {onReply ? (
          <button
            type="button"
            onClick={onReply}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-navy transition-colors hover:bg-peach"
          >
            <CornerDownRight aria-hidden="true" size={15} className="rtl:-scale-x-100" />
            {t.thread.reply}
          </button>
        ) : null}
        <FlagButton type="comment" id={comment.id} t={t} closeLabel={closeLabel} />
      </div>
    </div>
  );
}

interface CommunityThreadProps {
  id: string;
  t: Messages["community"];
  closeLabel: string;
}

/** One story with its supportive messages and one level of replies, plus the form to add a message. */
export function CommunityThreadView({ id, t, closeLabel }: CommunityThreadProps) {
  const [version, setVersion] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [replyTo, setReplyTo] = useState<{ id: number; alias: string } | null>(null);
  const [alias, setAlias] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const key = `${id}|${version}`;

  useEffect(() => {
    const controller = new AbortController();
    getThread(id, controller.signal)
      .then((thread) => setLoaded({ key, thread }))
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        const apiError = caught instanceof ApiError ? caught : new ApiError("error", 0);
        setLoaded({ key, thread: null, error: apiError });
      });
    return () => controller.abort();
    // `key` stands for id and version.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const thread = loaded?.thread ?? null;

  function updatePost(next: CommunityPost) {
    setLoaded((current) => (current?.thread ? { ...current, thread: { ...current.thread, ...next } } : current));
  }

  function reply(target: { id: number; author_alias: string | null }) {
    setReplyTo({ id: target.id, alias: target.author_alias || t.post.anonymous });
    field.current?.focus();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!thread || busy || body.trim().length < COMMUNITY_LIMITS.commentMin) return;
    setBusy(true);
    setError(null);
    try {
      await createComment(thread.id, { body: body.trim(), alias: alias.trim() || undefined, parent_id: replyTo?.id });
      setBody("");
      setReplyTo(null);
      setNotice(t.thread.sent);
      setVersion((value) => value + 1);
    } catch (caught) {
      setError(t.composer.errors[writeErrorKind(caught)]);
    } finally {
      setBusy(false);
    }
  }

  const back = (
    <Link href="/community" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-navy hover:underline">
      <ArrowRight aria-hidden="true" size={16} className="rotate-180 rtl:rotate-0" />
      {t.thread.back}
    </Link>
  );

  if (!loaded) {
    return (
      <p role="status" className="py-10 text-center text-sm text-muted">
        {t.states.loading}
      </p>
    );
  }

  if (!thread) {
    const missing = loaded.error?.status === 404;
    return (
      <EmptyState
        title={missing ? t.thread.notFound : t.states.error}
        action={
          missing ? (
            <Link href="/community" className="text-sm font-bold text-navy underline underline-offset-4">
              {t.thread.backToFeed}
            </Link>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setVersion((value) => value + 1)}>
              {t.states.retry}
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>{back}</div>
      <PostCard post={thread} t={t} closeLabel={closeLabel} onChange={updatePost} full />

      <section aria-labelledby="thread-comments">
        <h2 id="thread-comments" className="text-xl font-bold text-navy">
          {t.thread.commentsTitle} ({thread.comments_count})
        </h2>

        <div className="mt-4 flex flex-col gap-3">
          {thread.comments.length === 0 ? <p className="rounded-card bg-surface p-5 text-sm">{t.thread.empty}</p> : null}
          {thread.comments.map((comment) => (
            <Card key={comment.id} tone="surface" className="p-3 sm:p-4">
              <CommentItem comment={comment} t={t} closeLabel={closeLabel} onReply={() => reply(comment)} />
              {comment.replies.length ? (
                <div className="mt-2 flex flex-col gap-2 border-s-2 border-primary/50 ps-3 sm:ms-4">
                  {comment.replies.map((item) => (
                    <CommentItem key={item.id} comment={item} t={t} closeLabel={closeLabel} />
                  ))}
                </div>
              ) : null}
            </Card>
          ))}
        </div>

        <form onSubmit={submit} className="mt-6 flex flex-col gap-3 rounded-card bg-peach p-4 sm:p-6" noValidate>
          {replyTo ? (
            <p className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-navy">
              {fill(t.thread.replyingTo, { alias: replyTo.alias })}
              <button type="button" onClick={() => setReplyTo(null)} className="text-xs font-normal underline underline-offset-4">
                {t.thread.cancelReply}
              </button>
            </p>
          ) : null}
          <label htmlFor="comment-body" className="sr-only">
            {t.thread.placeholder}
          </label>
          <textarea
            id="comment-body"
            ref={field}
            rows={3}
            value={body}
            maxLength={COMMUNITY_LIMITS.commentMax}
            onChange={(event) => setBody(event.target.value)}
            placeholder={t.thread.placeholder}
            dir="auto"
            className={cn(fieldClass, "py-3 leading-7")}
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label htmlFor="comment-alias" className="sr-only">
              {t.thread.aliasPlaceholder}
            </label>
            <input
              id="comment-alias"
              value={alias}
              maxLength={COMMUNITY_LIMITS.alias}
              onChange={(event) => setAlias(event.target.value)}
              placeholder={t.thread.aliasPlaceholder}
              autoComplete="off"
              dir="auto"
              className={cn(fieldClass, "min-h-11 sm:max-w-xs")}
            />
            <Button type="submit" disabled={busy || body.trim().length < COMMUNITY_LIMITS.commentMin}>
              {busy ? t.thread.sending : t.thread.send}
            </Button>
          </div>
          <p className="text-xs text-navy/80">{t.composer.reminder}</p>
          {error ? (
            <p role="alert" className="text-sm font-bold text-navy">
              {error}
            </p>
          ) : null}
          {notice ? (
            <p role="status" className="text-sm font-bold text-navy">
              {notice}
            </p>
          ) : null}
        </form>
      </section>
    </div>
  );
}
