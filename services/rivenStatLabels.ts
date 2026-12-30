import { statTagToLocTag } from "../config/shared/rivenStatDisplayNames";
import { getGameLocale, localizeName } from "./gameLocale";

// DE writes riven stats as value templates ("|val|% de multidisparo"). Cutting the
// template down to the stat noun is only checked per language: particles, prefixes
// and word order differ, so each locale keeps its own cleaner.
const STAT_LABEL_LOCALES: ReadonlySet<string> = new Set(["es", "tr"]);

// "de", "del" and "de los" lead the noun once the value is cut away.
const LEADING_PARTICLE = /^(?:de\s+los|de\s+las|del|de)\s+/i;

// Turkish writes the percent sign before the value ("%|val| Kritik Şans"), glues the
// seconds unit to it ("|val|sn Kombo Süresi") and closes faction stats with a verb
// ("Grineer'a |val| Hasar verir").
const TURKISH_PLACEHOLDER = /%?\s*\|[A-Za-z0-9_]+\|\s*(?:sn|s)?/g;
const TURKISH_TRAILING_VERB = /\s+verir$/i;

// Templates that read as a sentence on the mod card rather than a label.
const TURKISH_LABEL_OVERRIDES: Readonly<Record<string, string>> = Object.freeze({
  SlideAttackCritChanceMod: "Kayarak Saldırı Kritik Şansı",
});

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

/** Turkish template cleanup: "%|val| Kritik Şans" -> "Kritik Şans". */
export function turkishStatLabelFromTemplate(template: string): string | null {
  const cleaned = template
    .replace(/<[^>]*>/g, "")
    .replace(TURKISH_PLACEHOLDER, " ")
    .replace(/%/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(TURKISH_TRAILING_VERB, "")
    .trim();
  if (!cleaned) return null;
  return cleaned.charAt(0).toLocaleUpperCase("tr-TR") + cleaned.slice(1);
}

/**
 * Stat label in the game language, or null when English applies. Presentation only:
 * scan, grading and WFM matching keep speaking the English labels.
 */
export function localizedStatLabel(tag: string, melee = false): string | null {
  const locale = getGameLocale();
  if (!STAT_LABEL_LOCALES.has(locale)) return null;
  const override = locale === "tr" ? TURKISH_LABEL_OVERRIDES[tag] : undefined;
  if (override) return override;
  const locTag = statTagToLocTag(tag, melee);
  if (!locTag) return null;
  const template = localizeName(locTag, "");
  if (!template) return null;
  return locale === "tr" ? turkishStatLabelFromTemplate(template) : statLabelFromTemplate(template);
}
