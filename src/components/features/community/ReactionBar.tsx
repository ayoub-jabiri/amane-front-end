"use client";

import { Hand, Heart, Zap } from "lucide-react";
import { useState } from "react";
import { toggleReaction } from "@/lib/api/community";
import { ApiError } from "@/lib/api/client";
import { reactionTypes, type CommunityPost, type ReactionType } from "@/lib/schemas/community";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const icons = { heart: Heart, strength: Zap, hug: Hand } as const;

interface ReactionBarProps {
  post: CommunityPost;
  /** Receives the updated post: first the optimistic one, then the server's counts (or the original on failure). */
  onChange: (post: CommunityPost) => void;
  t: Messages["community"];
}

/**
 * Supportive reactions only (support, courage, solidarity): there is no dislike. Each one toggles for this visitor,
 * updating the counts at once and settling on the server's answer.
 */
export function ReactionBar({ post, onChange, t }: ReactionBarProps) {
  const [pending, setPending] = useState<ReactionType | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function toggle(type: ReactionType) {
    if (pending) return;
    setPending(type);
    setError(null);
    const active = post.viewer_reactions.includes(type);
    const optimistic: CommunityPost = {
      ...post,
      viewer_reactions: reactionTypes.filter((candidate) => (candidate === type ? !active : post.viewer_reactions.includes(candidate))),
      reactions_count: { ...post.reactions_count, [type]: Math.max(0, post.reactions_count[type] + (active ? -1 : 1)) },
    };
    onChange(optimistic);
    try {
      onChange({ ...optimistic, ...(await toggleReaction(post.id, type)) });
    } catch (caught) {
      onChange(post);
      setError(caught instanceof ApiError && caught.kind === "rateLimited" ? t.states.rateLimited : t.states.error);
    } finally {
      setPending(null);
    }
  }

  return (
    <div>
      <div role="group" aria-label={t.post.reactionsLabel} className="flex flex-wrap gap-2">
        {reactionTypes.map((type) => {
          const Icon = icons[type];
          const active = post.viewer_reactions.includes(type);
          return (
            <button
              key={type}
              type="button"
              aria-pressed={active}
              disabled={pending !== null}
              onClick={() => toggle(type)}
              className={cn(
                "inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm transition-[background-color,color,transform] duration-200",
                "active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:opacity-70",
                active ? "bg-primary font-bold text-navy-deep" : "bg-peach text-navy hover:bg-primary/25",
              )}
            >
              <Icon aria-hidden="true" size={16} strokeWidth={2} fill={active ? "currentColor" : "none"} />
              <span>{t.post[type]}</span>
              <span className="min-w-4 text-center font-bold tabular-nums">{post.reactions_count[type]}</span>
            </button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-navy">
          {error}
        </p>
      ) : null}
    </div>
  );
}
