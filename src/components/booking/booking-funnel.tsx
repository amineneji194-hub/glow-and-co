"use client";

import { useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, Check, Clock, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { BookingService } from "@/lib/catalog";
import { formatMillimes } from "@/lib/money";
import { formatInSalonTime, now, salonDayKey } from "@/lib/time";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

type StaffLite = {
  id: string;
  display_name: string;
  title: string | null;
  photo_url: string | null;
};
type Slot = { slot_start: string; staff_id: string };

const ERROR_CODES = [
  "SLOT_TAKEN",
  "TOO_SOON",
  "TOO_FAR",
  "SALON_CLOSED",
  "SERVICE_UNAVAILABLE",
  "INVALID_PHONE",
  "DUPLICATE_BOOKING",
] as const;

function extractCode(message: string): string {
  return ERROR_CODES.find((c) => message.includes(c)) ?? "generic";
}

export function BookingFunnel({
  services,
  staff,
  serviceStaff,
  categories,
  waNumber,
  initialServiceId,
}: {
  services: BookingService[];
  staff: StaffLite[];
  serviceStaff: Array<{ service_id: string; staff_id: string }>;
  categories: Array<{ id: string; name: string; slug: string }>;
  waNumber: string;
  initialServiceId: string | null;
}) {
  const t = useTranslations("booking");
  const supabase = useMemo(() => createClient(), []);

  const validInitial =
    initialServiceId && services.some((s) => s.id === initialServiceId)
      ? initialServiceId
      : null;

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(validInitial ? 2 : 1);
  const [serviceId, setServiceId] = useState<string | null>(validInitial);
  const [staffId, setStaffId] = useState<string | null>(null); // null = peu importe
  const [slot, setSlot] = useState<Slot | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    note: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<"confirmed" | "pending" | null>(null);

  const service = services.find((s) => s.id === serviceId) ?? null;

  const eligibleStaff = useMemo(() => {
    const ids = new Set(
      serviceStaff
        .filter((x) => x.service_id === serviceId)
        .map((x) => x.staff_id),
    );
    return staff.filter((s) => ids.has(s.id));
  }, [serviceStaff, staff, serviceId]);

  // Déclenché par les handlers (pas par un effet) avec la praticienne explicite,
  // pour éviter de lire un état encore non appliqué.
  const fetchSlots = useCallback(
    async (staffValue: string | null) => {
      if (!serviceId) return;
      setLoadingSlots(true);
      setError(null);
      const from = salonDayKey(now());
      const to = salonDayKey(new Date(now().getTime() + 14 * 86_400_000));
      const { data, error: rpcError } = await supabase.rpc("get_availability", {
        p_service_id: serviceId,
        // null = « peu importe » ; PostgREST l'accepte (type généré non-nullable).
        p_staff_id: staffValue as string,
        p_date_from: from,
        p_date_to: to,
      });
      if (rpcError) {
        setError(t("errors.generic"));
        setSlots([]);
      } else {
        setSlots((data ?? []) as Slot[]);
      }
      setLoadingSlots(false);
    },
    [serviceId, supabase, t],
  );

  function chooseStaff(value: string | null) {
    setStaffId(value);
    setStep(3);
    void fetchSlots(value);
  }

  const days = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const s of slots) {
      const key = salonDayKey(s.slot_start);
      const list = map.get(key);
      if (list) list.push(s);
      else map.set(key, [s]);
    }
    return [...map.entries()];
  }, [slots]);

  const canSubmit =
    form.firstName.trim().length > 0 && form.phone.trim().length >= 6;

  async function submit() {
    if (!service || !slot) return;
    setSubmitting(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc("create_booking", {
      p_service_id: service.id,
      p_staff_id: staffId as string,
      p_slot_start: slot.slot_start,
      p_first_name: form.firstName.trim(),
      p_last_name: form.lastName.trim(),
      p_phone: form.phone.trim(),
      p_client_note: form.note.trim(),
    });
    setSubmitting(false);
    if (rpcError) {
      const code = extractCode(rpcError.message);
      setError(t(`errors.${code}` as Parameters<typeof t>[0]));
      if (code === "SLOT_TAKEN") {
        setSlot(null);
        setStep(3);
        void fetchSlots(staffId);
      }
      return;
    }
    setResult(service.requires_approval ? "pending" : "confirmed");
    setStep(5);
  }

  const waHref = useMemo(() => {
    if (!service || !slot) return "#";
    const date = formatInSalonTime(slot.slot_start, "EEEE d MMMM");
    const time = formatInSalonTime(slot.slot_start, "HH:mm");
    const msg = t("confirm.waMessage", {
      service: service.name,
      date,
      time,
      name: form.firstName,
    });
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;
  }, [service, slot, form.firstName, waNumber, t]);

  function reset() {
    setStep(1);
    setServiceId(null);
    setStaffId(null);
    setSlot(null);
    setSlots([]);
    setForm({ firstName: "", lastName: "", phone: "", note: "" });
    setResult(null);
    setError(null);
  }

  // ── Étape 5 : confirmation ────────────────────────────────────────────────
  if (step === 5 && service && slot) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card p-8 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Check className="size-7" />
        </div>
        <h1 className="mt-5 font-heading text-2xl font-semibold text-foreground">
          {result === "pending"
            ? t("confirm.titlePending")
            : t("confirm.titleConfirmed")}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {result === "pending" ? t("confirm.pending") : t("confirm.confirmed")}
        </p>

        <div className="mx-auto mt-6 max-w-sm rounded-xl bg-secondary/50 p-4 text-left text-sm">
          <p className="font-medium text-foreground">{service.name}</p>
          <p className="mt-1 text-muted-foreground capitalize">
            {formatInSalonTime(slot.slot_start, "EEEE d MMMM · HH:mm")}
          </p>
          <p className="text-muted-foreground">
            {form.firstName} {form.lastName}
          </p>
        </div>

        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex h-11 w-full max-w-sm items-center justify-center gap-2 rounded-lg bg-[#25D366] px-5 font-medium text-white transition-opacity hover:opacity-90"
        >
          {t("confirm.waCta")}
        </a>
        <div className="mt-3">
          <Button variant="ghost" onClick={reset}>
            {t("confirm.newBooking")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Stepper step={step} t={t} />

      {error && (
        <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {/* ── Étape 1 : prestation ──────────────────────────────────────────── */}
      {step === 1 && (
        <div className="mt-6 space-y-8">
          <h1 className="font-heading text-2xl font-semibold text-foreground">
            {t("service.title")}
          </h1>
          {categories.map((cat) => {
            const list = services.filter((s) => s.category_id === cat.id);
            if (list.length === 0) return null;
            return (
              <div key={cat.id}>
                <h2 className="mb-2 text-sm font-medium tracking-wide text-muted-foreground uppercase">
                  {cat.name}
                </h2>
                <div className="space-y-2">
                  {list.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setServiceId(s.id);
                        setStaffId(null);
                        setStep(2);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-border/70 bg-card px-4 py-3 text-left transition-colors hover:border-primary hover:bg-secondary/40"
                    >
                      <span>
                        <span className="block font-medium text-card-foreground">
                          {s.name}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {t("service.duration", { count: s.duration_minutes })}
                        </span>
                      </span>
                      <span className="text-sm font-semibold whitespace-nowrap text-foreground">
                        {s.price_is_from ? `${t("service.from")} ` : ""}
                        {formatMillimes(s.price_millimes, { currency: "DT" })}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Étape 2 : praticienne ─────────────────────────────────────────── */}
      {step === 2 && service && (
        <div className="mt-6">
          <StepHeader onBack={() => setStep(1)} t={t} />
          <h1 className="mt-2 font-heading text-2xl font-semibold text-foreground">
            {t("staff.title")}
          </h1>
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={() => chooseStaff(null)}
              className="flex w-full items-center justify-between rounded-xl border border-primary/40 bg-secondary/40 px-4 py-3 text-left transition-colors hover:border-primary"
            >
              <span className="font-medium text-foreground">
                {t("staff.any")}
              </span>
              <span className="text-xs text-muted-foreground">
                {t("staff.anyHint")}
              </span>
            </button>
            {eligibleStaff.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => chooseStaff(m.id)}
                className="flex w-full items-center gap-3 rounded-xl border border-border/70 bg-card px-4 py-3 text-left transition-colors hover:border-primary hover:bg-secondary/40"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-secondary font-heading text-sm text-secondary-foreground">
                  {m.display_name.charAt(0)}
                </span>
                <span>
                  <span className="block font-medium text-card-foreground">
                    {m.display_name}
                  </span>
                  {m.title && (
                    <span className="text-sm text-muted-foreground">
                      {m.title}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Étape 3 : créneau ─────────────────────────────────────────────── */}
      {step === 3 && service && (
        <div className="mt-6">
          <StepHeader onBack={() => setStep(2)} t={t} />
          <h1 className="mt-2 font-heading text-2xl font-semibold text-foreground">
            {t("slot.title")}
          </h1>

          {loadingSlots ? (
            <p className="mt-8 flex items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              {t("slot.loading")}
            </p>
          ) : days.length === 0 ? (
            <p className="mt-8 rounded-lg bg-secondary/50 px-4 py-6 text-center text-muted-foreground">
              {t("slot.none")}
            </p>
          ) : (
            <div className="mt-4 space-y-6">
              {days.map(([key, daySlots]) => (
                <div key={key}>
                  <p className="mb-2 font-medium text-foreground capitalize">
                    {formatInSalonTime(daySlots[0]!.slot_start, "EEEE d MMMM")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {daySlots.map((s) => (
                      <button
                        key={s.slot_start + s.staff_id}
                        type="button"
                        onClick={() => {
                          setSlot(s);
                          setStep(4);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-border/70 bg-card px-3 py-2 text-sm transition-colors hover:border-primary hover:bg-secondary/40"
                      >
                        <Clock className="size-3.5 text-muted-foreground" />
                        {formatInSalonTime(s.slot_start, "HH:mm")}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Étape 4 : coordonnées ─────────────────────────────────────────── */}
      {step === 4 && service && slot && (
        <div className="mt-6">
          <StepHeader onBack={() => setStep(3)} t={t} />
          <h1 className="mt-2 font-heading text-2xl font-semibold text-foreground">
            {t("details.title")}
          </h1>

          <div className="mt-4 rounded-xl bg-secondary/50 p-4 text-sm">
            <p className="font-medium text-foreground">{service.name}</p>
            <p className="text-muted-foreground capitalize">
              {formatInSalonTime(slot.slot_start, "EEEE d MMMM · HH:mm")}
            </p>
          </div>

          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field
                label={t("details.firstName")}
                value={form.firstName}
                onChange={(v) => setForm((f) => ({ ...f, firstName: v }))}
                required
              />
              <Field
                label={t("details.lastName")}
                value={form.lastName}
                onChange={(v) => setForm((f) => ({ ...f, lastName: v }))}
              />
            </div>
            <Field
              label={t("details.phone")}
              type="tel"
              value={form.phone}
              onChange={(v) => setForm((f) => ({ ...f, phone: v }))}
              hint={t("details.phoneHint")}
              required
            />
            <Field
              label={t("details.note")}
              value={form.note}
              onChange={(v) => setForm((f) => ({ ...f, note: v }))}
            />
          </div>

          <Button
            className="mt-6 w-full"
            size="lg"
            disabled={!canSubmit || submitting}
            onClick={submit}
          >
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {submitting ? t("details.submitting") : t("details.submit")}
          </Button>
        </div>
      )}
    </div>
  );
}

function Stepper({
  step,
  t,
}: {
  step: number;
  t: ReturnType<typeof useTranslations>;
}) {
  const labels = [
    t("steps.service"),
    t("steps.staff"),
    t("steps.slot"),
    t("steps.details"),
  ];
  return (
    <ol className="flex items-center gap-2 text-xs">
      {labels.map((label, i) => {
        const n = i + 1;
        const done = step > n;
        const active = step === n;
        return (
          <li key={label} className="flex items-center gap-2">
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full font-medium",
                active && "bg-primary text-primary-foreground",
                done && "bg-primary/20 text-primary",
                !active && !done && "bg-secondary text-muted-foreground",
              )}
            >
              {done ? <Check className="size-3.5" /> : n}
            </span>
            <span
              className={cn(
                "hidden sm:inline",
                active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {label}
            </span>
            {n < 4 && <span className="text-border">·</span>}
          </li>
        );
      })}
    </ol>
  );
}

function StepHeader({
  onBack,
  t,
}: {
  onBack: () => void;
  t: ReturnType<typeof useTranslations>;
}) {
  return (
    <button
      type="button"
      onClick={onBack}
      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      {t("common.back")}
    </button>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  hint,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  hint?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-foreground">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
      />
      {hint && (
        <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>
      )}
    </label>
  );
}
