import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

// Page témoin de la phase 0a : valide le thème Glow & Co et l'i18n (zéro chaîne
// en dur — tout passe par next-intl).
export default function Home() {
  const t = useTranslations("home");
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-24 text-center">
      <div className="space-y-3">
        <p className="text-sm font-medium tracking-[0.3em] text-muted-foreground uppercase">
          {t("eyebrow")}
        </p>
        <h1 className="font-heading text-5xl font-semibold tracking-tight text-primary sm:text-6xl">
          {t("title")}
        </h1>
        <p className="mx-auto max-w-md text-lg text-muted-foreground">
          {t("tagline")}
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button size="lg">{t("ctaBook")}</Button>
        <Button size="lg" variant="outline">
          {t("ctaServices")}
        </Button>
      </div>
    </main>
  );
}
