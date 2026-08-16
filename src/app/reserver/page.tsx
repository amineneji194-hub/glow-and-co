import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";

import { BookingFunnel } from "@/components/booking/booking-funnel";
import { getBookingData } from "@/lib/catalog";
import { toWaMeNumber } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";

export default async function ReserverPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const [t, data, { service }] = await Promise.all([
    getTranslations("booking"),
    getBookingData(),
    searchParams,
  ]);

  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("salon_settings")
    .select("phone")
    .eq("id", 1)
    .single();
  const waNumber = toWaMeNumber(settings?.phone ?? "+21629340101");

  return (
    <div className="min-h-full bg-background">
      <header className="border-b border-border/60">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            {t("backHome")}
          </Link>
          <span className="font-heading text-lg font-semibold text-primary">
            Glow &amp; Co
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 py-8">
        <BookingFunnel
          services={data.services}
          staff={data.staff}
          serviceStaff={data.serviceStaff}
          categories={data.categories}
          waNumber={waNumber}
          initialServiceId={service ?? null}
        />
      </main>
    </div>
  );
}
