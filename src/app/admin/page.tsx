import { Agenda, type AgendaBlock } from "@/components/admin/agenda";
import { getBookingData } from "@/lib/catalog";
import { now, salonDayKey, startOfSalonDay, zonedTimeToUtc } from "@/lib/time";
import { createClient } from "@/lib/supabase/server";

const DAY = 86_400_000;

function shiftKey(dateKey: string, days: number): string {
  const anchor = zonedTimeToUtc(`${dateKey}T12:00:00`);
  return salonDayKey(new Date(anchor.getTime() + days * DAY));
}

export default async function AdminAgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; view?: string }>;
}) {
  const params = await searchParams;
  const view = params.view === "week" ? "week" : "day";
  const dateKey = params.date ?? salonDayKey(now());

  const anchor = zonedTimeToUtc(`${dateKey}T12:00:00`);

  // Plage de requête selon la vue.
  let rangeStart: Date;
  let rangeEnd: Date;
  let weekDays: string[] = [];
  if (view === "week") {
    // Semaine commençant lundi (ISO 1=lun … 7=dim).
    const dow = isoWeekday(dateKey);
    const monday = shiftKey(dateKey, -(dow - 1));
    weekDays = Array.from({ length: 7 }, (_, i) => shiftKey(monday, i));
    rangeStart = startOfSalonDay(zonedTimeToUtc(`${monday}T12:00:00`));
    rangeEnd = new Date(
      startOfSalonDay(zonedTimeToUtc(`${weekDays[6]}T12:00:00`)).getTime() +
        DAY,
    );
  } else {
    rangeStart = startOfSalonDay(anchor);
    rangeEnd = new Date(rangeStart.getTime() + DAY);
  }

  const supabase = await createClient();
  const [staffRes, apptRes, booking] = await Promise.all([
    supabase
      .from("staff")
      .select("id, display_name, color, sort_order")
      .eq("is_active", true)
      .order("sort_order"),
    supabase
      .from("appointments")
      .select(
        "id, status, starts_at, ends_at, clients(first_name, last_name, phone), appointment_items(id, staff_id, starts_at, ends_at, services(name))",
      )
      .gte("starts_at", rangeStart.toISOString())
      .lt("starts_at", rangeEnd.toISOString())
      .neq("status", "cancelled")
      .order("starts_at"),
    getBookingData(),
  ]);

  const blocks: AgendaBlock[] = [];
  for (const a of apptRes.data ?? []) {
    const client = a.clients as {
      first_name: string;
      last_name: string | null;
      phone: string;
    } | null;
    const items = (a.appointment_items ?? []) as Array<{
      id: string;
      staff_id: string;
      starts_at: string;
      ends_at: string;
      services: { name: string } | null;
    }>;
    for (const it of items) {
      blocks.push({
        id: it.id,
        appointmentId: a.id,
        staffId: it.staff_id,
        start: it.starts_at,
        end: it.ends_at,
        status: a.status,
        serviceName: it.services?.name ?? "",
        clientName: client
          ? `${client.first_name} ${client.last_name ?? ""}`.trim()
          : "",
        clientPhone: client?.phone ?? "",
      });
    }
  }

  return (
    <Agenda
      view={view}
      dateKey={dateKey}
      todayKey={salonDayKey(now())}
      prevKey={shiftKey(dateKey, view === "week" ? -7 : -1)}
      nextKey={shiftKey(dateKey, view === "week" ? 7 : 1)}
      weekDays={weekDays}
      staff={staffRes.data ?? []}
      blocks={blocks}
      services={booking.services}
      serviceStaff={booking.serviceStaff}
    />
  );
}

function isoWeekday(dateKey: string): number {
  // 1 = lundi … 7 = dimanche
  const d = new Date(`${dateKey}T00:00:00Z`);
  const js = d.getUTCDay(); // 0=dim … 6=sam
  return js === 0 ? 7 : js;
}
