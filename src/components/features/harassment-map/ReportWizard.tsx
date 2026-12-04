"use client";

import {
  Check,
  CheckCircle2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { motion } from "motion/react";
import dynamic from "next/dynamic";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { GuidanceLinks } from "@/components/features/harassment-map/GuidanceLinks";
import {
  clearReportDraft,
  peekReportDraft,
  type ReportDraft,
} from "@/components/features/harassment-map/reportDraft";
import { Link } from "@/components/i18n/navigation";
import { easeOutSoft } from "@/components/motion/variants";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { ApiError } from "@/lib/api/errors";
import { submitReport } from "@/lib/api/harassment";
import { EVIDENCE_REFERENCE } from "@/lib/schemas/evidence";
import { isInsideMorocco } from "@/lib/geo/morocco";
import { snapToCell } from "@/lib/geo/snapToCell";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type {
  GuidanceLink,
  HarassmentCategory,
  HarassmentCategoryId,
  HarassmentCity,
  HarassmentPeriod,
  HarassmentPeriodId,
} from "@/types";

// MapLibre needs WebGL and `window`, and the map is opt-in, so it loads only when opened.
const ReportPositionMap = dynamic(
  () => import("@/components/features/harassment-map/ReportPositionMap"),
  { ssr: false },
);

interface ReportWizardProps {
  cities: HarassmentCity[];
  categories: HarassmentCategory[];
  periods: HarassmentPeriod[];
  guidanceLinks: GuidanceLink[];
  t: Messages["mapReport"];
  mapLabels: Messages["mapView"];
  /** Optional step: link an evidence receipt (declared on /evidence) to the report. Hidden when not provided. */
  evidence?: Messages["evidence"]["reportStep"];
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
 * Anonymous, three-step report flow. Collects only a ~150 m cell, a category and a time of day —
 * never free text. State lives in memory and is cleared on cancel and after submission.
 */
export function ReportWizard({
  cities,
  categories,
  periods,
  guidanceLinks,
  t,
  mapLabels,
  evidence,
}: ReportWizardProps) {
  // Peek (not take) so StrictMode's double initialiser still sees the draft; it's cleared after mount.
  const [place, setPlace] = useState<ReportDraft | null>(peekReportDraft);
  const [choosing, setChoosing] = useState(() => peekReportDraft() === null);
  const [cityId, setCityId] = useState("");
  const [areaId, setAreaId] = useState("");
  const [mapOpen, setMapOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [step, setStep] = useState(0);
  const [categoryId, setCategoryId] = useState<HarassmentCategoryId | "">("");
  const [periodId, setPeriodId] = useState<HarassmentPeriodId | "">("");
  const [consent, setConsent] = useState(false);
  const [evidenceRef, setEvidenceRef] = useState("");
  const [status, setStatus] = useState<Status>("editing");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hasInteracted = useRef(false);

  useEffect(() => clearReportDraft(), []);

  // Move focus to the new step heading so screen-reader and keyboard users follow along.
  useEffect(() => {
    if (hasInteracted.current) headingRef.current?.focus();
  }, [step, status]);

  function choosePlace(next: ReportDraft) {
    setPlace(next);
    setChoosing(false);
    setMapOpen(false);
    setError(null);
  }

  function chooseArea(nextCityId: string, nextAreaId: string) {
    setAreaId(nextAreaId);
    const area = cities
      .find((city) => city.id === nextCityId)
      ?.areas.find((item) => item.id === nextAreaId);
    if (area)
      choosePlace({
        position: snapToCell(area.lat, area.lng),
        label: area.label,
      });
  }

  // Location is asked for only on this click; the exact point is snapped and dropped immediately.
  function locate() {
    if (!navigator.geolocation) return setError(t.position.locateError);
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        if (!isInsideMorocco(coords.latitude, coords.longitude))
          return setError(t.position.outside);
        choosePlace({
          position: snapToCell(coords.latitude, coords.longitude),
        });
      },
      () => {
        setLocating(false);
        setError(t.position.locateError);
      },
      { enableHighAccuracy: false, maximumAge: 0, timeout: 15_000 },
    );
  }

  function clearAnswers() {
    setPlace(null);
    setChoosing(true);
    setCityId("");
    setAreaId("");
    setMapOpen(false);
    setCategoryId("");
    setPeriodId("");
    setConsent(false);
    setEvidenceRef("");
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
    if (step === 0 && !place) return setError(t.positionRequired);
    if (step === 1 && (!categoryId || !periodId)) return setError(t.required);
    if (step < LAST_STEP) return goTo(step + 1);
    if (!consent) return setError(t.consentRequired);
    const reference = evidenceRef.trim().toUpperCase();
    if (evidence && reference && !EVIDENCE_REFERENCE.test(reference)) return setError(evidence.invalid);
    if (!place) return goTo(0);
    if (!categoryId || !periodId) return goTo(1);

    setStatus("submitting");
    setError(null);
    try {
      await submitReport({
        position: place.position,
        category: categoryId,
        period: periodId,
        consent,
        ...(evidence && reference ? { evidenceReference: reference } : {}),
      });
      hasInteracted.current = true;
      clearAnswers();
      setStatus("done");
    } catch (submitError) {
      setStatus("editing");
      const kind = submitError instanceof ApiError ? submitError.kind : undefined;
      setError(
        kind === "rateLimited"
          ? t.rateLimited
          : kind === "invalid"
            ? t.invalid
            : kind === "unavailable"
              ? t.unavailable
              : t.submitError,
      );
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

  const placeName = place ? (place.label ?? t.position.approximate) : undefined;
  const city = cities.find((item) => item.id === cityId);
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
                  {t.position.legend}
                </h2>
              </legend>
              <p className="mt-2 text-sm">{t.position.hint}</p>

              {place ? (
                <div
                  aria-live="polite"
                  className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4"
                >
                  <MapPin
                    aria-hidden="true"
                    size={20}
                    className="shrink-0 text-navy"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs">{t.position.selected}</p>
                    <p className="font-bold text-navy">{placeName}</p>
                    {place.label ? (
                      <p className="text-xs">{t.position.approximate}</p>
                    ) : null}
                  </div>
                  {choosing ? null : (
                    <button
                      type="button"
                      onClick={() => setChoosing(true)}
                      className="min-h-11 px-2 text-sm font-bold text-navy underline underline-offset-4"
                    >
                      {t.position.change}
                    </button>
                  )}
                </div>
              ) : null}

              {choosing ? (
                <div className="mt-5 space-y-6">
                  <div>
                    <p className="font-bold text-navy">
                      {t.position.listTitle}
                    </p>
                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <Select
                        id="report-city"
                        label={t.position.city}
                        value={cityId}
                        onChange={(event) => {
                          setCityId(event.target.value);
                          setAreaId("");
                          setError(null);
                        }}
                        options={[
                          { value: "", label: t.position.cityPlaceholder },
                          ...cities.map((item) => ({
                            value: item.id,
                            label: item.name,
                          })),
                        ]}
                      />
                      <Select
                        id="report-area"
                        label={t.position.area}
                        value={areaId}
                        disabled={!city}
                        onChange={(event) =>
                          chooseArea(cityId, event.target.value)
                        }
                        options={[
                          { value: "", label: t.position.areaPlaceholder },
                          ...(city?.areas ?? []).map((area) => ({
                            value: area.id,
                            label: area.label,
                          })),
                        ]}
                      />
                    </div>
                  </div>

                  <div>
                    <Button
                      variant="outline"
                      onClick={locate}
                      disabled={locating}
                      leftIcon={<LocateFixed aria-hidden="true" size={18} />}
                    >
                      {locating ? t.position.locating : t.position.locate}
                    </Button>
                    <p className="mt-2 text-xs leading-6">
                      {t.position.locateHint}
                    </p>
                  </div>

                  <div>
                    <p className="font-bold text-navy">{t.position.mapTitle}</p>
                    {mapOpen ? (
                      <div className="mt-3">
                        <ReportPositionMap
                          initial={
                            place
                              ? [place.position.lat, place.position.lng]
                              : null
                          }
                          onUse={(position) => choosePlace({ position })}
                          t={t.position}
                          labels={mapLabels}
                        />
                      </div>
                    ) : (
                      <>
                        <p className="mt-2 text-xs leading-6">
                          {t.position.mapConsent}
                        </p>
                        <Button
                          variant="outline"
                          className="mt-3"
                          onClick={() => setMapOpen(true)}
                          leftIcon={<MapIcon aria-hidden="true" size={18} />}
                        >
                          {t.position.openMap}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ) : null}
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
                className="mt-3 grid gap-3 sm:grid-cols-2"
              >
                {periods.map((period) => (
                  <Choice
                    key={period.id}
                    name="period"
                    value={period.id}
                    checked={periodId === period.id}
                    onChange={(value) => {
                      setPeriodId(value as HarassmentPeriodId);
                      setError(null);
                    }}
                  >
                    {period.label}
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
                      [t.steps[0], placeName],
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
              {evidence ? (
                <div className="mt-5 rounded-2xl border border-border bg-white p-4">
                  <label htmlFor="evidence-reference" className="text-sm font-bold text-navy">
                    {evidence.title}
                  </label>
                  <p className="mt-1 text-xs leading-6 text-muted">{evidence.help}</p>
                  <input
                    id="evidence-reference"
                    type="text"
                    dir="ltr"
                    value={evidenceRef}
                    maxLength={20}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="EV-2026-XXXXXX"
                    aria-label={evidence.label}
                    onChange={(event) => {
                      setEvidenceRef(event.target.value);
                      setError(null);
                    }}
                    className="mt-3 min-h-12 w-full rounded-2xl border border-border bg-white px-4 font-mono text-sm uppercase text-navy hover:border-navy/40 focus:border-navy focus:ring-2 focus:ring-navy/15 focus:outline-none"
                  />
                  <Link href="/evidence" target="_blank" rel="noopener" className="mt-3 inline-block text-sm font-bold text-navy underline underline-offset-4">
                    {evidence.record}
                  </Link>
                </div>
              ) : null}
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
