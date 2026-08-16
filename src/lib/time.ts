/**
 * Temps et fuseaux (règle absolue n°2).
 *
 * - On stocke tout en UTC (`timestamptz`).
 * - On affiche dans le fuseau du salon (`Africa/Tunis`).
 * - On ne code JAMAIS l'offset en dur. `Africa/Tunis` est UTC+1 toute l'année
 *   (la Tunisie a supprimé l'heure d'été en 2009), mais le code ne le suppose
 *   jamais : tout passe par la base de fuseaux via date-fns-tz. Si la Tunisie
 *   rétablit l'heure d'été, le système suit sans modification de code.
 * - Aucun `new Date()` nu dans la logique métier : passer par `now()`.
 */
import {
  formatInTimeZone,
  fromZonedTime,
  getTimezoneOffset,
  toZonedTime,
} from "date-fns-tz";
import { fr } from "date-fns/locale";

export const SALON_TIMEZONE = "Africa/Tunis";

/** Instant courant. Seul point sanctionné pour créer un `Date` « maintenant ». */
export function now(): Date {
  return new Date();
}

/**
 * Heure murale (telle qu'affichée dans le fuseau) → instant UTC.
 * Ex. « 2026-08-15T10:00:00 » à Africa/Tunis → 2026-08-15T09:00:00Z.
 */
export function zonedTimeToUtc(
  wallTime: string | Date,
  timeZone: string = SALON_TIMEZONE,
): Date {
  return fromZonedTime(wallTime, timeZone);
}

/**
 * Instant UTC → `Date` dont les champs (getHours, …) lisent l'heure murale du
 * fuseau. À n'utiliser que pour dériver un affichage, pas pour stocker.
 */
export function utcToZonedTime(
  instant: Date | string | number,
  timeZone: string = SALON_TIMEZONE,
): Date {
  return toZonedTime(instant, timeZone);
}

/** Formate un instant UTC pour l'affichage dans le fuseau du salon (locale fr). */
export function formatInSalonTime(
  instant: Date | string | number,
  formatStr: string,
  timeZone: string = SALON_TIMEZONE,
): string {
  return formatInTimeZone(instant, timeZone, formatStr, { locale: fr });
}

/**
 * Offset d'un fuseau à un instant donné, en minutes (est = positif), lu dans la
 * base de fuseaux. Jamais codé en dur. Africa/Tunis → 60 en toute saison ;
 * Europe/Paris → 60 l'hiver, 120 l'été (preuve que la logique est générale).
 */
export function timezoneOffsetMinutes(
  instant: Date | string | number,
  timeZone: string = SALON_TIMEZONE,
): number {
  const date = instant instanceof Date ? instant : new Date(instant);
  return getTimezoneOffset(timeZone, date) / 60_000;
}

/** Début du jour (00:00 heure murale) contenant `instant`, renvoyé en UTC. */
export function startOfSalonDay(
  instant: Date | string | number,
  timeZone: string = SALON_TIMEZONE,
): Date {
  const dateStr = formatInTimeZone(instant, timeZone, "yyyy-MM-dd");
  return fromZonedTime(`${dateStr}T00:00:00.000`, timeZone);
}

/** Fin du jour (23:59:59.999 heure murale) contenant `instant`, renvoyé en UTC. */
export function endOfSalonDay(
  instant: Date | string | number,
  timeZone: string = SALON_TIMEZONE,
): Date {
  const dateStr = formatInTimeZone(instant, timeZone, "yyyy-MM-dd");
  return fromZonedTime(`${dateStr}T23:59:59.999`, timeZone);
}

/** Clé de jour « yyyy-MM-dd » dans le fuseau du salon (regroupement, requêtes). */
export function salonDayKey(
  instant: Date | string | number,
  timeZone: string = SALON_TIMEZONE,
): string {
  return formatInTimeZone(instant, timeZone, "yyyy-MM-dd");
}
