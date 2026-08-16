import { Button } from "@/components/ui/button";

// Page témoin de la phase 0a : valide le thème Glow & Co (palette, polices, bouton).
// Les chaînes seront migrées vers next-intl à l'étape suivante (aucune chaîne en dur).
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-24 text-center">
      <div className="space-y-3">
        <p className="text-sm font-medium tracking-[0.3em] text-muted-foreground uppercase">
          Hair · Make-up · Nails · Spa
        </p>
        <h1 className="font-heading text-5xl font-semibold tracking-tight text-primary sm:text-6xl">
          Glow &amp; Co
        </h1>
        <p className="mx-auto max-w-md text-lg text-muted-foreground">
          Studio de beauté à Hammam-Lif — réservation en ligne, 7j/7.
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button size="lg">Prendre rendez-vous</Button>
        <Button size="lg" variant="outline">
          Découvrir les prestations
        </Button>
      </div>
    </main>
  );
}
