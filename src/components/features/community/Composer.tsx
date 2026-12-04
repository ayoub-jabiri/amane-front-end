"use client";

import { ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { fill, writeErrorKind } from "@/components/features/community/format";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { PillFilter } from "@/components/ui/PillFilter";
import { createPost } from "@/lib/api/community";
import { COMMUNITY_LIMITS, communityCategories, communityCategorySchema, type CommunityCategory, type CommunityPost } from "@/lib/schemas/community";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface ComposerProps {
  t: Messages["community"];
  closeLabel: string;
  onClose: () => void;
  /** Called with the saved story; `visible` is false when posts wait for a moderator (pre-moderation). */
  onPosted: (post: CommunityPost, visible: boolean) => void;
}

const fieldClass =
  "w-full rounded-2xl border border-border bg-white px-4 text-[0.9375rem] text-navy placeholder:text-muted transition-[border-color,box-shadow] " +
  "hover:border-navy/40 focus:border-navy focus:ring-2 focus:ring-navy/15 focus:outline-none";

/** The "Share my story" dialog: type, optional nickname and title, the story, and the safety reminder. */
export function Composer({ t, closeLabel, onClose, onPosted }: ComposerProps) {
  const c = t.composer;
  const [category, setCategory] = useState<CommunityCategory>("experience");
  const [alias, setAlias] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const length = body.trim().length;
  const tooShort = length < COMMUNITY_LIMITS.postMin;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (tooShort || busy) return;
    setBusy(true);
    setError(null);
    try {
      const post = await createPost({ category, alias: alias.trim() || undefined, title: title.trim() || undefined, body: body.trim() });
      onPosted(post, post.status !== "pending");
    } catch (caught) {
      setError(c.errors[writeErrorKind(caught)]);
      setBusy(false);
    }
  }

  return (
    <Dialog title={c.title} closeLabel={closeLabel} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <div className="flex items-start gap-3 rounded-2xl bg-peach p-4 text-sm leading-6 text-navy">
          <ShieldCheck aria-hidden="true" size={20} className="mt-0.5 shrink-0" />
          <p>{c.reminder}</p>
        </div>

        <div>
          <p id="composer-category" className="mb-2 text-sm font-bold text-navy">
            {c.category}
          </p>
          <PillFilter
            label={c.category}
            value={category}
            onChange={(value) => setCategory(communityCategorySchema.parse(value))}
            options={communityCategories.map((value) => ({ value, label: t.categories[value] }))}
          />
        </div>

        <div>
          <label htmlFor="composer-alias" className="mb-2 block text-sm font-bold text-navy">
            {c.alias}
          </label>
          <input
            id="composer-alias"
            value={alias}
            maxLength={COMMUNITY_LIMITS.alias}
            onChange={(event) => setAlias(event.target.value)}
            placeholder={c.aliasPlaceholder}
            autoComplete="off"
            dir="auto"
            className={cn(fieldClass, "min-h-12")}
          />
          <p className="mt-1.5 text-xs text-muted">{c.aliasHelp}</p>
        </div>

        <div>
          <label htmlFor="composer-title" className="mb-2 block text-sm font-bold text-navy">
            {c.titleField}
          </label>
          <input
            id="composer-title"
            value={title}
            maxLength={COMMUNITY_LIMITS.title}
            onChange={(event) => setTitle(event.target.value)}
            autoComplete="off"
            dir="auto"
            className={cn(fieldClass, "min-h-12")}
          />
        </div>

        <div>
          <label htmlFor="composer-body" className="mb-2 block text-sm font-bold text-navy">
            {c.body}
          </label>
          <textarea
            id="composer-body"
            value={body}
            rows={7}
            maxLength={COMMUNITY_LIMITS.postMax}
            onChange={(event) => setBody(event.target.value)}
            placeholder={c.bodyPlaceholder}
            dir="auto"
            required
            aria-describedby="composer-counter"
            className={cn(fieldClass, "py-3 leading-7")}
          />
          <p id="composer-counter" className="mt-1.5 text-end text-xs text-muted" dir="ltr">
            {fill(c.counter, { count: body.length, max: COMMUNITY_LIMITS.postMax })}
          </p>
        </div>

        {error ? (
          <p role="alert" className="rounded-2xl border border-navy/20 bg-surface p-3 text-sm text-navy">
            {error}
          </p>
        ) : null}
        {!error && length > 0 && tooShort ? (
          <p className="text-xs text-muted">{fill(c.errors.tooShort, { min: COMMUNITY_LIMITS.postMin })}</p>
        ) : null}

        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            {c.cancel}
          </Button>
          <Button type="submit" disabled={tooShort || busy}>
            {busy ? c.submitting : c.submit}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
