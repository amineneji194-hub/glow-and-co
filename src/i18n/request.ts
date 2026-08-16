import { getRequestConfig } from "next-intl/server";

// Application mono-locale (français). Pas de routing de locale : la locale est
// fixe. Ajouter l'arabe plus tard = ajouter un fichier messages/<locale>.json
// et introduire le routing.
export const locale = "fr" as const;

export default getRequestConfig(async () => {
  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
