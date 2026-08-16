/**
 * Argent = millimes entiers (règle absolue n°1).
 *
 * Le dinar tunisien a 3 décimales : 1 dinar = 1000 millimes. On stocke et on
 * calcule TOUJOURS en millimes entiers ; le `number` flottant n'apparaît qu'aux
 * frontières (saisie utilisateur, affichage), jamais dans un total.
 *
 * `19.900 TND` (dix-neuf dinars et neuf cents millimes) se stocke `19900`.
 */

export const MILLIMES_PER_DINAR = 1000;
export const DEFAULT_CURRENCY = "TND";

/**
 * Convertit un montant en dinars (flottant, ex. saisie 19.9) en millimes entiers.
 * Arrondit — c'est le seul endroit où un flottant touche un montant, et il est
 * neutralisé immédiatement. Ne jamais faire `dinars * 1000` à la main ailleurs.
 */
export function dinarsToMillimes(dinars: number): number {
  if (!Number.isFinite(dinars)) {
    throw new Error(`dinarsToMillimes attend un nombre fini, reçu : ${dinars}`);
  }
  return Math.round(dinars * MILLIMES_PER_DINAR);
}

/** Millimes entiers → dinars flottants. À n'utiliser que pour l'affichage. */
export function millimesToDinars(millimes: number): number {
  assertIntegerMillimes(millimes);
  return millimes / MILLIMES_PER_DINAR;
}

export interface FormatMillimesOptions {
  /** Suffixe de devise ; `null` pour n'afficher que le nombre. Défaut : "TND". */
  currency?: string | null;
  /** Séparateur décimal dinars/millimes. Défaut : "," (français). */
  decimalSeparator?: string;
  /** Séparateur de milliers. Défaut : " " (espace). */
  groupSeparator?: string;
}

/**
 * Formate des millimes entiers pour l'affichage.
 * Ex. `19900` → `"19,900 TND"`, `1234567` → `"1 234,567 TND"`, `-500` → `"-0,500 TND"`.
 *
 * NB : séparateur décimal par défaut = virgule (convention française). Si Safa
 * préfère le point, passer `decimalSeparator: "."` — à confirmer côté produit.
 */
export function formatMillimes(
  millimes: number,
  options: FormatMillimesOptions = {},
): string {
  assertIntegerMillimes(millimes);
  const {
    currency = DEFAULT_CURRENCY,
    decimalSeparator = ",",
    groupSeparator = " ",
  } = options;

  const negative = millimes < 0;
  const abs = Math.abs(millimes);
  const dinars = Math.floor(abs / MILLIMES_PER_DINAR);
  const rest = abs % MILLIMES_PER_DINAR;

  const dinarsStr = String(dinars).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    groupSeparator,
  );
  const millimesStr = String(rest).padStart(3, "0");
  const amount = `${negative ? "-" : ""}${dinarsStr}${decimalSeparator}${millimesStr}`;
  return currency ? `${amount} ${currency}` : amount;
}

/**
 * Parse une saisie utilisateur en millimes entiers. Tolère le point ou la
 * virgule comme séparateur décimal, les espaces (y compris insécables) et un
 * suffixe de devise. Les chiffres après le séparateur sont des millimes
 * (complétés à droite sur 3 positions) : `"19,9"` → `19900`, `"0,009"` → `9`.
 */
export function parseMillimes(input: string): number {
  // \s couvre aussi l'espace insécable (U+00A0) en JavaScript.
  let s = input
    .trim()
    .replace(/(tnd|dt|dinars?|millimes?)/gi, "")
    .replace(/\s/g, "");
  if (s === "") {
    throw new Error(`Montant invalide : "${input}"`);
  }

  const negative = s.startsWith("-");
  if (negative || s.startsWith("+")) {
    s = s.slice(1);
  }

  const parts = s.split(/[.,]/);
  if (parts.length > 2) {
    throw new Error(`Montant invalide : "${input}"`);
  }
  const dinarsPart = parts[0] ?? "";
  const fracPart = parts[1] ?? "";
  if (!/^\d*$/.test(dinarsPart) || !/^\d*$/.test(fracPart)) {
    throw new Error(`Montant invalide : "${input}"`);
  }
  if (dinarsPart === "" && fracPart === "") {
    throw new Error(`Montant invalide : "${input}"`);
  }

  const dinars = dinarsPart === "" ? 0 : Number.parseInt(dinarsPart, 10);
  const millimes =
    fracPart === ""
      ? 0
      : Number.parseInt(fracPart.padEnd(3, "0").slice(0, 3), 10);
  const total = dinars * MILLIMES_PER_DINAR + millimes;
  return negative ? -total : total;
}

function assertIntegerMillimes(millimes: number): void {
  if (!Number.isInteger(millimes)) {
    throw new Error(
      `Un montant en millimes doit être un entier, reçu : ${millimes}. ` +
        `N'utilisez jamais de flottant pour un montant.`,
    );
  }
}
