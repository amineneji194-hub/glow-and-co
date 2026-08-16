/**
 * Normalisation des numéros de téléphone tunisiens en E.164 (`+216XXXXXXXX`).
 *
 * Le numéro est la clé naturelle de la cliente (identité, WhatsApp). Sans
 * normalisation, « 29340101 », « 29 340 101 » et « +216 29 340 101 » créent
 * trois fiches pour la même personne.
 *
 * ⚠️ La source de vérité est la fonction SQL `normalize_tn_phone()` côté base
 * (phase 1) : dernière ligne de défense, y compris à l'import CSV. Ce module sert
 * à la saisie/affichage côté client. Un test de parité SQL ↔ TS sera ajouté en
 * phase 2 pour garantir qu'ils traitent les mêmes cas de façon identique.
 */

export const TN_COUNTRY_CODE = "216";
export const TN_E164_PREFIX = "+216";
/** Longueur du numéro national tunisien (hors indicatif). */
export const TN_NATIONAL_LENGTH = 8;

/**
 * Normalise une saisie en E.164 tunisien. Tolère espaces, tirets, points,
 * parenthèses, le préfixe international `+216` / `00216`, le `00` d'accès
 * international et le numéro national nu à 8 chiffres.
 * Lève une erreur si le résultat n'est pas un numéro tunisien valide.
 */
export function normalizeTnPhone(input: string): string {
  const cleaned = input.replace(/[^\d+]/g, "");

  let digits: string;
  if (cleaned.startsWith("+")) {
    digits = cleaned.slice(1);
  } else if (cleaned.startsWith("00")) {
    // Préfixe d'accès international (« 00 ») → on le retire.
    digits = cleaned.slice(2);
  } else {
    digits = cleaned;
  }

  let national: string;
  if (
    digits.startsWith(TN_COUNTRY_CODE) &&
    digits.length === TN_COUNTRY_CODE.length + TN_NATIONAL_LENGTH
  ) {
    national = digits.slice(TN_COUNTRY_CODE.length);
  } else if (digits.length === TN_NATIONAL_LENGTH) {
    national = digits;
  } else {
    throw new Error(`Numéro de téléphone tunisien invalide : "${input}"`);
  }

  // Un numéro national tunisien commence par 2-9 (0 et 1 ne sont pas attribués).
  if (!/^[2-9]\d{7}$/.test(national)) {
    throw new Error(`Numéro de téléphone tunisien invalide : "${input}"`);
  }

  return `${TN_E164_PREFIX}${national}`;
}

/** `true` si l'entrée est un numéro tunisien normalisable. */
export function isValidTnPhone(input: string): boolean {
  try {
    normalizeTnPhone(input);
    return true;
  } catch {
    return false;
  }
}

/**
 * Formate un E.164 tunisien pour l'affichage : `+216 29 340 101`.
 * Accepte aussi une saisie non normalisée (elle est normalisée d'abord).
 */
export function formatTnPhone(input: string): string {
  const e164 = normalizeTnPhone(input);
  const national = e164.slice(TN_E164_PREFIX.length);
  return `${TN_E164_PREFIX} ${national.slice(0, 2)} ${national.slice(2, 5)} ${national.slice(5)}`;
}

/**
 * Numéro pour un lien `wa.me` : chiffres uniquement, sans « + » ni espaces
 * (ex. `21629340101`). Utilisé par le repli WhatsApp.
 */
export function toWaMeNumber(input: string): string {
  return normalizeTnPhone(input).slice(1);
}
