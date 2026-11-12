"use client";

import { Check, CheckCircle2, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { GuidanceLinks } from "@/components/features/harassment-map/GuidanceLinks";
import { easeOutSoft } from "@/components/motion/variants";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { submitAnonymousHarassmentReport } from "@/lib/api/harassment";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type {
  GuidanceLink,
  HarassmentCategory,
  HarassmentCategoryId,
  HarassmentPeriod,
  HarassmentPeriodId,
  HarassmentRegion,
} from "@/types";

interface ReportWizardProps {
  regions: HarassmentRegion[];
  categories: HarassmentCategory[];
  periods: HarassmentPeriod[];
  guidanceLinks: GuidanceLink[];
  t: Messages["mapReport"];
}

type Status = "editing" | "submitting" | "done";

const LAST_STEP = 2;

function Choice({
  name,
  value,
  checked,
  onChange,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex min-h-13 cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition-colors",
        checked
          ? "border-navy bg-peach"
          : "border-border bg-white hover:border-navy/40",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="mt-1 size-4 shrink-0 accent-navy"
      />
      <span className="text-sm leading-6">{children}</span>
    </label>
  );
}

/**
 * Anonymous, three-step report flow. Collects only a broad region, a category and an optional period.
 * State lives in memory and is cleared on cancel and after submission.
 */
export function ReportWizard({
  regions,
  categories,
  periods,
  guidanceLinks,
  t,
}: ReportWizardProps) {
  const [step, setStep] = useState(0);
  const [regionId, setRegionId] = useState("");
  const [categoryId, setCategoryId] = useState<HarassmentCategoryId | "">("");
  const [periodId, setPeriodId] = useState<HarassmentPeriodId | "">("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>("editing");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hasInteracted = useRef(false);

  // Move focus to the new step heading so screen-reader and keyboard users follow along.
  useEffect(() => {
    if (hasInteracted.current) headingRef.current?.focus();
  }, [step, status]);

  function clearAnswers() {
    setRegionId("");
    setCategoryId("");
    setPeriodId("");
    setConsent(false);
    setError(null);
    setStep(0);
  }

  function goTo(next: number) {
    hasInteracted.current = true;
    setError(null);
    setNotice(null);
    setStep(next);
  }

  function cancel() {
    hasInteracted.current = true;
    clearAnswers();
    setStatus("editing");
    setNotice(t.cancelled);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === 0 && !regionId) return setError(t.required);
    if (step === 1 && !categoryId) return setError(t.required);
    if (step < LAST_STEP) return goTo(step + 1);
    if (!consent) return setError(t.consentRequired);
    if (!categoryId) return goTo(1);

    setStatus("submitting");
    setError(null);
    try {
      await submitAnonymousHarassmentReport({
        regionId,
        categoryId,
        periodId: periodId || undefined,
        consent,
      });
      hasInteracted.current = true;
      clearAnswers();
      setStatus("done");
    } catch {
      setStatus("editing");
      setError(t.submitError);
    }
  }

  if (status === "done") {
    return (
      <motion.section
        aria-labelledby="report-done-title"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: easeOutSoft }}
        className="space-y-8"
      >
        <div className="rounded-card bg-peach p-6 sm:p-8">
          <CheckCircle2
            aria-hidden="true"
            size={32}
            strokeWidth={1.75}
            className="text-navy"
          />
          <h2
            id="report-done-title"
            ref={headingRef}
            tabIndex={-1}
            className="mt-3 text-2xl font-bold text-navy focus:outline-none"
          >
            {t.confirmation.title}
          </h2>
          <p className="mt-2 font-bold text-navy">{t.confirmation.body}</p>
          <ul className="mt-5 space-y-3">
            {t.confirmation.facts.map((fact) => (
              <li
                key={fact}
                className="flex items-start gap-3 text-sm leading-7"
              >
                <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-white text-navy">
                  <Check aria-hidden="true" size={13} strokeWidth={3} />
                </span>
                {fact}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button href="/map" variant="secondary">
              {t.confirmation.backToMap}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setNotice(null);
                setStatus("editing");
              }}
            >
              {t.confirmation.again}
            </Button>
          </div>
        </div>
        <GuidanceLinks links={guidanceLinks} title={t.confirmation.nextTitle} />
      </motion.section>
    );
  }

  const regionName = regions.find((region) => region.id === regionId)?.name;
  const categoryName = categories.find(
    (category) => category.id === categoryId,
  )?.label;
  const periodName = periods.find((period) => period.id === periodId)?.label;
  const submitting = status === "submitting";
  const errorId = "report-error";

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
      <form
        onSubmit={handleSubmit}
        aria-label={t.formLabel}
        noValidate
        className="rounded-card bg-surface p-5 sm:p-8"
      >
        <ol className="flex gap-2" aria-label={t.formLabel}>
          {t.steps.map((label, index) => (
            <li
              key={label}
              aria-current={index === step ? "step" : undefined}
              className={cn(
                "flex flex-1 flex-col gap-2 text-xs",
                index <= step ? "font-bold text-navy" : "text-muted",
              )}
            >
              <span
                className={cn(
                  "h-1.5 rounded-full transition-colors",
                  index <= step ? "bg-primary" : "bg-border",
                )}
              />
              {label}
            </li>
          ))}
        </ol>

        <p className="mt-6 text-xs">
          {t.stepLabel} {step + 1} {t.of} {LAST_STEP + 1}
        </p>

        <motion.fieldset
          key={step}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: easeOutSoft }}
          aria-describedby={error ? errorId : undefined}
          disabled={submitting}
          className="mt-2"
        >
          {step === 0 ? (
            <>
              <legend className="contents">
                <h2
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-xl font-bold text-navy focus:outline-none"
                >
                  {t.region.legend}
                </h2>
              </legend>
              <p className="mt-2 text-sm">{t.region.hint}</p>
              <Select
                id="report-region"
                label={t.region.label}
                value={regionId}
                onChange={(event) => {
                  setRegionId(event.target.value);
                  setError(null);
                }}
                required
                aria-invalid={Boolean(error) && !regionId}
                className="mt-5"
                options={[
                  { value: "", label: t.region.placeholder },
                  ...regions.map((region) => ({
                    value: region.id,
                    label: region.name,
                  })),
                ]}
              />
            </>
          ) : null}

          {step === 1 ? (
            <>
              <legend className="contents">
                <h2
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-xl font-bold text-navy focus:outline-none"
                >
                  {t.category.legend}
                </h2>
              </legend>
              <p className="mt-2 text-sm">{t.category.hint}</p>
              <div
                role="radiogroup"
                aria-label={t.category.legend}
                className="mt-5 grid gap-3 sm:grid-cols-2"
              >
                {categories.map((category) => (
                  <Choice
                    key={category.id}
                    name="category"
                    value={category.id}
                    checked={categoryId === category.id}
                    onChange={(value) => {
                      setCategoryId(value as HarassmentCategoryId);
                      setError(null);
                    }}
                  >
                    <span className="block font-bold text-navy">
                      {category.label}
                    </span>
                    {category.description}
                  </Choice>
                ))}
              </div>
              <p id="report-period-label" className="mt-8 font-bold text-navy">
                {t.period.legend}
              </p>
              <div
                role="radiogroup"
                aria-labelledby="report-period-label"
                className="mt-3 grid gap-3 sm:grid-cols-3"
              >
                {[
                  ...periods.map((period) => ({
                    value: period.id as string,
                    label: period.label,
                  })),
                  { value: "", label: t.period.skip },
                ].map((option) => (
                  <Choice
                    key={option.value || "skip"}
                    name="period"
                    value={option.value}
                    checked={periodId === option.value}
                    onChange={(value) =>
                      setPeriodId(value as HarassmentPeriodId | "")
                    }
                  >
                    {option.label}
                  </Choice>
                ))}
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <legend className="contents">
                <h2
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-xl font-bold text-navy focus:outline-none"
                >
                  {t.consent.legend}
                </h2>
              </legend>
              <div className="mt-5 rounded-2xl bg-white p-5">
                <p className="text-sm font-bold text-navy">
                  {t.consent.summaryTitle}
                </p>
                <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                  {(
                    [
                      [t.steps[0], regionName],
                      [t.steps[1], categoryName],
                      [t.period.legend, periodName],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs">{label}</dt>
                      <dd className="font-bold text-navy">
                        {value ?? t.consent.notSpecified}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
              <ul className="mt-5 space-y-2">
                {t.consent.points.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-3 text-sm leading-7"
                  >
                    <ShieldCheck
                      aria-hidden="true"
                      size={16}
                      strokeWidth={2}
                      className="mt-1.5 shrink-0 text-navy"
                    />
                    {point}
                  </li>
                ))}
              </ul>
              <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-navy/30 bg-white p-4 text-sm leading-7 text-navy">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(event) => {
                    setConsent(event.target.checked);
                    setError(null);
                  }}
                  required
                  aria-invalid={Boolean(error) && !consent}
                  className="mt-1.5 size-4 shrink-0 accent-navy"
                />
                {t.consent.checkbox}
              </label>
            </>
          ) : null}
        </motion.fieldset>

        {error ? (
          <p
            id={errorId}
            role="alert"
            className="mt-4 text-sm font-bold text-navy"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={submitting}>
            {submitting ? t.submitting : step === LAST_STEP ? t.submit : t.next}
          </Button>
          {step > 0 ? (
            <Button
              variant="outline"
              onClick={() => goTo(step - 1)}
              disabled={submitting}
            >
              {t.back}
            </Button>
          ) : null}
          <button
            type="button"
            onClick={cancel}
            disabled={submitting}
            className="min-h-11 px-2 text-sm font-bold text-navy underline underline-offset-4 disabled:opacity-50 sm:ms-auto"
          >
            {t.cancel}
          </button>
        </div>
        <p role="status" className="mt-3 text-sm">
          {notice}
        </p>
      </form>

      <aside className="space-y-4 lg:sticky lg:top-28">
        <div className="rounded-card bg-peach p-6">
          <h2 className="flex items-center gap-2 font-bold text-navy">
            <ShieldCheck aria-hidden="true" size={18} strokeWidth={2} />
            {t.neverAskTitle}
          </h2>
          <ul className="mt-3 space-y-2">
            {t.neverAsk.map((item) => (
              <li key={item} className="flex gap-2 text-sm leading-7">
                <span
                  aria-hidden="true"
                  className="mt-3 size-1.5 shrink-0 rounded-full bg-navy"
                />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="rounded-card border border-border p-5 text-sm font-bold leading-7 text-navy">
          {t.demoNotice}
        </p>
      </aside>
    </div>
  );
}
