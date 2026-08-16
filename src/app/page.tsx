import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowRight, Clock, MapPin, Phone } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { getVitrineData } from "@/lib/catalog";
import { formatMillimes } from "@/lib/money";
import { cn } from "@/lib/utils";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1600&q=80";
const ABOUT_IMAGE =
  "https://images.unsplash.com/photo-1522337094846-8a818192de1f?w=1000&q=80";

function price(millimes: number, isFrom: boolean, fromLabel: string) {
  const value = formatMillimes(millimes, { currency: "DT" });
  return isFrom ? `${fromLabel} ${value}` : value;
}

export default async function HomePage() {
  const [t, data] = await Promise.all([getTranslations(), getVitrineData()]);
  const { categories, staff, packages, settings } = data;
  const phone = settings?.phone ?? "+21629340101";
  const telHref = `tel:${phone.replace(/\s/g, "")}`;

  return (
    <div className="bg-background text-foreground">
      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <Link
            href="/"
            className="font-heading text-xl font-semibold text-primary"
          >
            Glow &amp; Co
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#prestations" className="hover:text-foreground">
              {t("nav.services")}
            </a>
            <a href="#equipe" className="hover:text-foreground">
              {t("nav.team")}
            </a>
            <a href="#contact" className="hover:text-foreground">
              {t("nav.contact")}
            </a>
          </nav>
          <Link href="/reserver" className={buttonVariants({ size: "sm" })}>
            {t("nav.book")}
          </Link>
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden">
        <Image
          src={HERO_IMAGE}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-foreground/70 via-foreground/45 to-foreground/70" />
        <div className="relative mx-auto flex max-w-5xl flex-col items-center px-5 py-24 text-center sm:py-32">
          <p className="text-xs font-medium tracking-[0.35em] text-background/80 uppercase">
            {t("hero.eyebrow")}
          </p>
          <h1 className="mt-4 font-heading text-5xl font-semibold text-background sm:text-7xl">
            {t("hero.title")}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-background/90">
            {t("hero.subtitle")}
          </p>
          <p className="mt-2 text-sm text-background/70">{t("hero.since")}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/reserver" className={buttonVariants({ size: "lg" })}>
              {t("hero.ctaBook")}
              <ArrowRight />
            </Link>
            <a
              href="#prestations"
              className={cn(
                buttonVariants({ size: "lg", variant: "outline" }),
                "border-background/40 bg-background/10 text-background hover:bg-background/20 hover:text-background",
              )}
            >
              {t("hero.ctaServices")}
            </a>
          </div>
          <div className="mt-8 inline-flex items-center gap-2 rounded-full bg-background/15 px-4 py-1.5 text-sm text-background">
            <Clock className="size-4" />
            {t("hero.openBadge")}
          </div>
        </div>
      </section>

      {/* ── À propos ───────────────────────────────────────────── */}
      <section className="mx-auto max-w-5xl px-5 py-20">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image
              src={ABOUT_IMAGE}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 40rem"
              className="object-cover"
            />
          </div>
          <div>
            <h2 className="font-heading text-3xl font-semibold text-primary">
              {t("about.title")}
            </h2>
            <p className="mt-4 text-lg text-foreground/90">{t("about.lead")}</p>
            <p className="mt-4 text-muted-foreground">{t("about.body")}</p>
            <p className="mt-6 font-heading text-lg text-accent-foreground">
              {t("about.signature")}
            </p>
          </div>
        </div>
      </section>

      {/* ── Prestations ────────────────────────────────────────── */}
      <section id="prestations" className="bg-secondary/40 py-20">
        <div className="mx-auto max-w-5xl px-5">
          <div className="text-center">
            <h2 className="font-heading text-3xl font-semibold text-primary sm:text-4xl">
              {t("services.title")}
            </h2>
            <p className="mt-3 text-muted-foreground">
              {t("services.subtitle")}
            </p>
          </div>

          <div className="mt-12 space-y-12">
            {categories.map((cat) => (
              <div key={cat.id}>
                <h3 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                  {cat.name}
                </h3>
                <ul className="mt-4 divide-y divide-border/70 rounded-2xl border border-border/70 bg-card">
                  {cat.services.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between gap-4 px-5 py-4"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-card-foreground">
                          {s.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {t("services.minutes", { count: s.duration_minutes })}
                          {s.requires_approval
                            ? ` · ${t("services.approval")}`
                            : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-4">
                        <span className="text-right text-sm font-semibold whitespace-nowrap text-foreground">
                          {price(
                            s.price_millimes,
                            s.price_is_from,
                            t("services.from"),
                          )}
                        </span>
                        <Link
                          href={`/reserver?service=${s.id}`}
                          className={buttonVariants({
                            size: "sm",
                            variant: "ghost",
                          })}
                        >
                          {t("services.book")}
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {packages.length > 0 && (
              <div>
                <h3 className="font-heading text-xl font-semibold tracking-tight text-foreground">
                  {t("packages.title")}
                </h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {packages.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-accent/40 bg-card p-5"
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="font-heading text-lg font-semibold text-foreground">
                          {p.name}
                        </p>
                        <span className="text-sm font-semibold whitespace-nowrap text-foreground">
                          {formatMillimes(p.price_millimes, { currency: "DT" })}
                        </span>
                      </div>
                      {p.description && (
                        <p className="mt-2 text-sm text-muted-foreground">
                          {p.description}
                        </p>
                      )}
                      <a
                        href={telHref}
                        className="mt-4 inline-block text-sm font-medium text-primary hover:underline"
                      >
                        {t("packages.contact")}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Équipe ─────────────────────────────────────────────── */}
      <section id="equipe" className="mx-auto max-w-5xl px-5 py-20">
        <div className="text-center">
          <h2 className="font-heading text-3xl font-semibold text-primary sm:text-4xl">
            {t("team.title")}
          </h2>
          <p className="mt-3 text-muted-foreground">{t("team.subtitle")}</p>
        </div>
        <div className="mt-12 grid gap-8 sm:grid-cols-3">
          {staff.map((m) => (
            <div key={m.id} className="text-center">
              <div className="relative mx-auto aspect-square w-40 overflow-hidden rounded-full ring-2 ring-secondary">
                {m.photo_url && (
                  <Image
                    src={m.photo_url}
                    alt={m.display_name}
                    fill
                    sizes="10rem"
                    className="object-cover"
                  />
                )}
              </div>
              <p className="mt-4 font-heading text-lg font-semibold text-foreground">
                {m.display_name}
              </p>
              {m.title && (
                <p className="text-sm font-medium text-accent-foreground">
                  {m.title}
                </p>
              )}
              {m.bio && (
                <p className="mt-2 text-sm text-muted-foreground">{m.bio}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── Contact ────────────────────────────────────────────── */}
      <section id="contact" className="bg-secondary/40 py-20">
        <div className="mx-auto max-w-5xl px-5">
          <h2 className="text-center font-heading text-3xl font-semibold text-primary sm:text-4xl">
            {t("contact.title")}
          </h2>
          <div className="mt-12 grid gap-8 md:grid-cols-2">
            <div className="space-y-6">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 size-5 text-primary" />
                <div>
                  <p className="font-medium text-foreground">
                    {t("contact.addressTitle")}
                  </p>
                  <p className="text-muted-foreground">{settings?.address}</p>
                  {settings?.google_maps_url && (
                    <a
                      href={settings.google_maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      {t("contact.mapCta")}
                    </a>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 size-5 text-primary" />
                <div>
                  <p className="font-medium text-foreground">
                    {t("contact.hoursTitle")}
                  </p>
                  <p className="text-muted-foreground">{t("contact.hours")}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 size-5 text-primary" />
                <div>
                  <p className="font-medium text-foreground">
                    {t("contact.phoneTitle")}
                  </p>
                  <a
                    href={telHref}
                    className="text-muted-foreground hover:underline"
                  >
                    {phone}
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-4 pt-2">
                {settings?.instagram_url && (
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="text-primary hover:text-accent-foreground"
                  >
                    <InstagramIcon />
                  </a>
                )}
                {settings?.facebook_url && (
                  <a
                    href={settings.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="text-primary hover:text-accent-foreground"
                  >
                    <FacebookIcon />
                  </a>
                )}
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-border/70">
              <iframe
                title="Google Maps"
                className="h-full min-h-64 w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src="https://www.google.com/maps?q=Boumhal+Bel+Air+Hammam-Lif+Ben+Arous&output=embed"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer className="border-t border-border/60 py-10">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-2 px-5 text-center">
          <p className="font-heading text-lg font-semibold text-primary">
            Glow &amp; Co
          </p>
          <p className="text-sm text-muted-foreground">{t("footer.tagline")}</p>
          <p className="text-xs text-muted-foreground/80">
            {t("footer.rights", { year: 2026 })} · {t("footer.demo")}
          </p>
        </div>
      </footer>
    </div>
  );
}

// Icônes de marque (lucide ne les fournit plus) — SVG inline, taille 1.5rem.
function InstagramIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}
