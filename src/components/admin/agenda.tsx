"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Loader2, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button";
import type { BookingService } from "@/lib/catalog";
import { formatInSalonTime, salonDayKey, zonedTimeToUtc } from "@/lib/time";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

export type AgendaBlock = {
  id: string;
  appointmentId: string;
  staffId: string;
  start: string;
  end: string;
  status: string;
  serviceName: string;
  clientName: string;
  clientPhone: string;
};

type StaffCol = {
  id: string;
  display_name: string;
  color: string;
  sort_order: number;
};

const OPEN_MIN = 10 * 60; // 10:00
const CLOSE_MIN = 19 * 60; // 19:00
const PX_PER_MIN = 1.2;
const GRID_HEIGHT = (CLOSE_MIN - OPEN_MIN) * PX_PER_MIN;

function localMinutes(iso: string): number {
  const h = Number(formatInSalonTime(iso, "H"));
  const m = Number(formatInSalonTime(iso, "m"));
  return h * 60 + m;
}

function alpha(color: string, hex: string) {
  return /^#[0-9a-f]{6}$/i.test(color) ? `${color}${hex}` : color;
}

export function Agenda(props: {
  view: "day" | "week";
  dateKey: string;
  todayKey: string;
  prevKey: string;
  nextKey: string;
  weekDays: string[];
  staff: StaffCol[];
  blocks: AgendaBlock[];
  services: BookingService[];
  serviceStaff: Array<{ service_id: string; staff_id: string }>;
}) {
  const { view, dateKey, staff, blocks } = props;
  const t = useTranslations("admin");
  const router = useRouter();

  const [createPrefill, setCreatePrefill] = useState<{
    staffId?: string;
    date: string;
    time: string;
  } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AgendaBlock | null>(null);

  const anchor = zonedTimeToUtc(`${dateKey}T12:00:00`);
  const title =
    view === "week"
      ? `${capitalize(formatInSalonTime(zonedTimeToUtc(`${props.weekDays[0]}T12:00:00`), "d MMM"))} – ${capitalize(formatInSalonTime(zonedTimeToUtc(`${props.weekDays[6]}T12:00:00`), "d MMM"))}`
      : capitalize(formatInSalonTime(anchor, "EEEE d MMMM"));

  return (
    <div>
      {/* ── Barre d'outils ─────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            aria-label="Précédent"
            href={`/admin?date=${props.prevKey}&view=${view}`}
            className={buttonVariants({ variant: "outline", size: "icon-sm" })}
          >
            <ChevronLeft />
          </Link>
          <Link
            aria-label="Suivant"
            href={`/admin?date=${props.nextKey}&view=${view}`}
            className={buttonVariants({ variant: "outline", size: "icon-sm" })}
          >
            <ChevronRight />
          </Link>
          <Link
            href={`/admin?date=${props.todayKey}&view=${view}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {t("agenda.today")}
          </Link>
          <h1 className="ml-1 font-heading text-lg font-semibold text-foreground">
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-border p-0.5">
            <Link
              href={`/admin?date=${dateKey}&view=day`}
              className={cn(
                "rounded-md px-3 py-1 text-sm",
                view === "day"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground",
              )}
            >
              {t("agenda.day")}
            </Link>
            <Link
              href={`/admin?date=${dateKey}&view=week`}
              className={cn(
                "rounded-md px-3 py-1 text-sm",
                view === "week"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground",
              )}
            >
              {t("agenda.week")}
            </Link>
          </div>
          <Button
            size="sm"
            onClick={() => setCreatePrefill({ date: dateKey, time: "10:00" })}
          >
            <Plus />
            {t("agenda.newAppt")}
          </Button>
        </div>
      </div>

      {/* ── Vue ────────────────────────────────────────────────── */}
      <div className="mt-4">
        {view === "day" ? (
          <DayGrid
            staff={staff}
            blocks={blocks}
            onEmptyClick={(staffId, time) =>
              setCreatePrefill({ staffId, date: dateKey, time })
            }
            onBlockClick={setCancelTarget}
          />
        ) : (
          <WeekList
            weekDays={props.weekDays}
            staff={staff}
            blocks={blocks}
            onBlockClick={setCancelTarget}
            t={t}
          />
        )}
      </div>

      {createPrefill && (
        <CreateModal
          prefill={createPrefill}
          staff={staff}
          services={props.services}
          serviceStaff={props.serviceStaff}
          onClose={() => setCreatePrefill(null)}
          onCreated={() => {
            setCreatePrefill(null);
            router.refresh();
          }}
          t={t}
        />
      )}

      {cancelTarget && (
        <CancelModal
          block={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onCancelled={() => {
            setCancelTarget(null);
            router.refresh();
          }}
          t={t}
        />
      )}
    </div>
  );
}

function DayGrid({
  staff,
  blocks,
  onEmptyClick,
  onBlockClick,
}: {
  staff: StaffCol[];
  blocks: AgendaBlock[];
  onEmptyClick: (staffId: string, time: string) => void;
  onBlockClick: (b: AgendaBlock) => void;
}) {
  const hours = Array.from({ length: 10 }, (_, i) => 10 + i); // 10..19

  return (
    <div className="overflow-x-auto rounded-xl border border-border/70 bg-card">
      <div className="flex min-w-[640px]">
        {/* Colonne des heures */}
        <div className="w-14 shrink-0 border-r border-border/60">
          <div className="h-10" />
          <div className="relative" style={{ height: GRID_HEIGHT }}>
            {hours.map((h) => (
              <div
                key={h}
                className="absolute right-2 -translate-y-1/2 text-xs text-muted-foreground"
                style={{ top: (h * 60 - OPEN_MIN) * PX_PER_MIN }}
              >
                {h}h
              </div>
            ))}
          </div>
        </div>

        {/* Colonnes praticiennes */}
        {staff.map((s) => {
          const col = blocks.filter((b) => b.staffId === s.id);
          return (
            <div
              key={s.id}
              className="flex-1 border-r border-border/60 last:border-r-0"
            >
              <div
                className="flex h-10 items-center justify-center border-b border-border/60 text-sm font-medium"
                style={{ color: s.color }}
              >
                {s.display_name}
              </div>
              <div
                className="relative"
                style={{ height: GRID_HEIGHT }}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const y = e.clientY - rect.top;
                  const min = Math.round((y / PX_PER_MIN + OPEN_MIN) / 15) * 15;
                  const hh = String(Math.floor(min / 60)).padStart(2, "0");
                  const mm = String(min % 60).padStart(2, "0");
                  onEmptyClick(s.id, `${hh}:${mm}`);
                }}
              >
                {hours.map((h) => (
                  <div
                    key={h}
                    className="absolute inset-x-0 border-t border-border/40"
                    style={{ top: (h * 60 - OPEN_MIN) * PX_PER_MIN }}
                  />
                ))}
                {col.map((b) => {
                  const top = (localMinutes(b.start) - OPEN_MIN) * PX_PER_MIN;
                  const height = Math.max(
                    (localMinutes(b.end) - localMinutes(b.start)) * PX_PER_MIN,
                    22,
                  );
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onBlockClick(b);
                      }}
                      className="absolute inset-x-1 overflow-hidden rounded-md px-2 py-1 text-left text-xs shadow-sm"
                      style={{
                        top,
                        height,
                        backgroundColor: alpha(s.color, "26"),
                        borderLeft: `3px solid ${s.color}`,
                        opacity: b.status === "pending" ? 0.7 : 1,
                      }}
                    >
                      <span className="block font-medium text-foreground">
                        {formatInSalonTime(b.start, "HH:mm")} · {b.clientName}
                      </span>
                      <span className="block truncate text-muted-foreground">
                        {b.serviceName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeekList({
  weekDays,
  staff,
  blocks,
  onBlockClick,
  t,
}: {
  weekDays: string[];
  staff: StaffCol[];
  blocks: AgendaBlock[];
  onBlockClick: (b: AgendaBlock) => void;
  t: ReturnType<typeof useTranslations>;
}) {
  const colorOf = (id: string) =>
    staff.find((s) => s.id === id)?.color ?? "#8FA98B";

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
      {weekDays.map((day) => {
        const dayBlocks = blocks
          .filter((b) => salonDayKey(b.start) === day)
          .sort((a, b) => a.start.localeCompare(b.start));
        const anchor = zonedTimeToUtc(`${day}T12:00:00`);
        return (
          <div
            key={day}
            className="min-h-40 rounded-xl border border-border/70 bg-card p-2"
          >
            <p className="mb-2 text-center text-xs font-medium text-muted-foreground capitalize">
              {capitalize(formatInSalonTime(anchor, "EEE d"))}
            </p>
            <div className="space-y-1.5">
              {dayBlocks.length === 0 && (
                <p className="py-4 text-center text-xs text-muted-foreground/60">
                  {t("agenda.none")}
                </p>
              )}
              {dayBlocks.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onBlockClick(b)}
                  className="block w-full overflow-hidden rounded-md px-2 py-1 text-left text-xs"
                  style={{
                    backgroundColor: alpha(colorOf(b.staffId), "26"),
                    borderLeft: `3px solid ${colorOf(b.staffId)}`,
                    opacity: b.status === "pending" ? 0.7 : 1,
                  }}
                >
                  <span className="block font-medium text-foreground">
                    {formatInSalonTime(b.start, "HH:mm")}
                  </span>
                  <span className="block truncate text-muted-foreground">
                    {b.clientName}
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CreateModal({
  prefill,
  staff,
  services,
  serviceStaff,
  onClose,
  onCreated,
  t,
}: {
  prefill: { staffId?: string; date: string; time: string };
  staff: StaffCol[];
  services: BookingService[];
  serviceStaff: Array<{ service_id: string; staff_id: string }>;
  onClose: () => void;
  onCreated: () => void;
  t: ReturnType<typeof useTranslations>;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [staffId, setStaffId] = useState(prefill.staffId ?? staff[0]?.id ?? "");
  const [date, setDate] = useState(prefill.date);
  const [time, setTime] = useState(prefill.time);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const eligible = useMemo(() => {
    const ids = new Set(
      serviceStaff
        .filter((x) => x.service_id === serviceId)
        .map((x) => x.staff_id),
    );
    const list = staff.filter((s) => ids.has(s.id));
    return list.length > 0 ? list : staff;
  }, [serviceStaff, staff, serviceId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const slotStart = zonedTimeToUtc(`${date}T${time}:00`);
    const { error: rpcError } = await supabase.rpc("create_appointment_admin", {
      p_service_id: serviceId,
      p_staff_id: staffId,
      p_slot_start: slotStart.toISOString(),
      p_first_name: firstName.trim(),
      p_last_name: lastName.trim(),
      p_phone: phone.trim(),
      p_source: "walk_in",
      p_note: "",
    });
    setSaving(false);
    if (rpcError) {
      const code = ["SLOT_TAKEN", "INVALID_PHONE", "SERVICE_UNAVAILABLE"].find(
        (c) => rpcError.message.includes(c),
      );
      setError(t(`errors.${code ?? "generic"}` as Parameters<typeof t>[0]));
      return;
    }
    onCreated();
  }

  return (
    <Modal onClose={onClose} title={t("create.title")}>
      <form onSubmit={submit} className="space-y-3">
        <Select
          label={t("create.service")}
          value={serviceId}
          onChange={setServiceId}
          options={services.map((s) => ({ value: s.id, label: s.name }))}
        />
        <Select
          label={t("create.staff")}
          value={staffId}
          onChange={setStaffId}
          options={eligible.map((s) => ({
            value: s.id,
            label: s.display_name,
          }))}
        />
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label={t("create.date")}
            type="date"
            value={date}
            onChange={setDate}
          />
          <TextField
            label={t("create.time")}
            type="time"
            value={time}
            onChange={setTime}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label={t("create.firstName")}
            value={firstName}
            onChange={setFirstName}
            required
          />
          <TextField
            label={t("create.lastName")}
            value={lastName}
            onChange={setLastName}
          />
        </div>
        <TextField
          label={t("create.phone")}
          type="tel"
          value={phone}
          onChange={setPhone}
          required
        />
        {error && (
          <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            {t("create.cancel")}
          </Button>
          <Button type="submit" disabled={saving || !firstName || !phone}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            {saving ? t("create.submitting") : t("create.submit")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function CancelModal({
  block,
  onClose,
  onCancelled,
  t,
}: {
  block: AgendaBlock;
  onClose: () => void;
  onCancelled: () => void;
  t: ReturnType<typeof useTranslations>;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [saving, setSaving] = useState(false);

  async function cancel() {
    setSaving(true);
    await supabase
      .from("appointments")
      .update({
        status: "cancelled",
        cancelled_at: new Date().toISOString(),
        cancelled_by: "salon",
      })
      .eq("id", block.appointmentId);
    setSaving(false);
    onCancelled();
  }

  return (
    <Modal onClose={onClose} title={block.clientName}>
      <div className="space-y-1 text-sm">
        <p className="font-medium text-foreground">{block.serviceName}</p>
        <p className="text-muted-foreground capitalize">
          {formatInSalonTime(block.start, "EEEE d MMMM · HH:mm")}
        </p>
        <p className="text-muted-foreground">{block.clientPhone}</p>
        <p className="text-muted-foreground">
          {t(`status.${block.status}` as Parameters<typeof t>[0])}
        </p>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          {t("detail.keep")}
        </Button>
        <Button variant="destructive" onClick={cancel} disabled={saving}>
          {saving && <Loader2 className="size-4 animate-spin" />}
          {t("detail.cancelAppt")}
        </Button>
      </div>
    </Modal>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-border/70 bg-card p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold text-foreground">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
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
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
      />
    </label>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-foreground">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
