"use client";

import { MessageCircle } from "lucide-react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { Link } from "@/components/i18n/navigation";
import { FlagButton } from "@/components/features/community/FlagButton";
import { ReactionBar } from "@/components/features/community/ReactionBar";
import { fill, relativeTime } from "@/components/features/community/format";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { CommunityPost } from "@/lib/schemas/community";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface PostCardProps {
  post: CommunityPost;
  t: Messages["community"];
  closeLabel: string;
  onChange: (post: CommunityPost) => void;
  /** Full story page: the whole text, no link to the thread. In the feed long stories are clamped. */
  full?: boolean;
}

const categoryTone = { experience: "peach", advice: "white", healing: "primary", question: "outline", encouragement: "peach" } as const;

/** One shared story: category, anonymous alias, time, text, supportive reactions, comments link and "Report". */
export function PostCard({ post, t, closeLabel, onChange, full = false }: PostCardProps) {
  const locale = useLocale();
  const alias = post.author_alias || t.post.anonymous;
  const title = post.title || (full ? t.post.untitled : null);

  return (
    <Card as="article" tone="surface" className="flex flex-col gap-4" aria-labelledby={`post-${post.id}-title`}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <Badge tone={categoryTone[post.category]}>{t.categories[post.category]}</Badge>
        <span className="font-bold text-navy" dir="auto">
          {alias}
        </span>
        <span aria-hidden="true" className="text-muted">
          ·
        </span>
        <time dateTime={post.created_at} className="text-muted">
          {relativeTime(post.created_at, locale)}
        </time>
      </header>

      {title ? (
        <h2 id={`post-${post.id}-title`} className="text-xl font-bold text-navy" dir="auto">
          {title}
        </h2>
      ) : (
        <span id={`post-${post.id}-title`} className="sr-only">
          {t.post.untitled}
        </span>
      )}

      <p className={cn("text-[0.9375rem] leading-8 break-words whitespace-pre-line text-navy", !full && "line-clamp-6")} dir="auto">
        {post.body}
      </p>

      <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border/70 pt-4">
        <ReactionBar post={post} onChange={onChange} t={t} />
        <div className="flex items-center gap-1">
          {full ? null : (
            <Link
              href={`/community/${post.id}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-navy transition-colors hover:bg-peach"
            >
              <MessageCircle aria-hidden="true" size={16} />
              {fill(t.post.comments, { count: post.comments_count })}
              <span className="sr-only">· {t.post.readThread}</span>
            </Link>
          )}
          <FlagButton type="post" id={post.id} t={t} closeLabel={closeLabel} />
        </div>
      </footer>
    </Card>
  );
}
