import { statTagToLocTag } from "../config/shared/rivenStatDisplayNames";
import { getGameLocale, localizeName } from "./gameLocale";

// DE writes riven stats as value templates ("|val|% de multidisparo"). Cutting the
// template down to the stat noun is only checked against Spanish; other languages
// attach different particles, so they keep the English label until someone verifies them.
const STAT_LABEL_LOCALES: ReadonlySet<string> = new Set(["es"]);

// "de", "del" and "de los" lead the noun once the value is cut away.
const LEADING_PARTICLE = /^(?:de\s+los|de\s+las|del|de)\s+/i;

/** Reduces a DE stat template to its label: "|val|% de multidisparo" -> "Multidisparo". */
export function statLabelFromTemplate(template: string): string | null {
  const cleaned = template
    .replace(/<[^>]*>/g, "")
    .replace(/\|[A-Za-z0-9_]+\|\s*[%s]?/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(LEADING_PARTICLE, "")
    .trim();
  if (!cleaned) return null;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Stat label in the game language, or null when English applies. Presentation only:
 * scan, grading and WFM matching keep speaking the English labels.
 */
export function localizedStatLabel(tag: string, melee = false): string | null {
  if (!STAT_LABEL_LOCALES.has(getGameLocale())) return null;
  const locTag = statTagToLocTag(tag, melee);
  if (!locTag) return null;
  const template = localizeName(locTag, "");
  return template ? statLabelFromTemplate(template) : null;
}
