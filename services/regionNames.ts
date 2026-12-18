// Shared node/mission/faction naming from DE's own region table and language
// dictionaries. Used by the arbitration schedule and the world-state parser.

import { normalizeErrorMessage } from "../config/shared/errors";
import { titleCase } from "../config/shared/textNormalize";
import { mainMessage } from "../ipc/overlayI18n";
import { readPepDict, readPepExport } from "./bundledGameData";
import { DEFAULT_GAME_LOCALE, getGameLocale } from "./gameLocale";
import { withScope } from "./logger";

const log = withScope("regionNames");

/** Only Infestation and Orokin differ from the FC_ tail fallback; in game they
 *  read as Infested and Corrupted. The rest are spelled out for the whole set. */
const FACTION_LABELS: Record<string, string> = {
  FC_GRINEER: "Grineer",
  FC_CORPUS: "Corpus",
  FC_INFESTATION: "Infested",
  FC_OROKIN: "Corrupted",
  FC_SENTIENT: "Sentient",
  FC_NARMER: "Narmer",
};

type RegionEntry = {
  name?: unknown;
  systemName?: unknown;
  systemIndex?: unknown;
  missionName?: unknown;
  missionType?: unknown;
  faction?: unknown;
  secondaryFaction?: unknown;
  minEnemyLevel?: unknown;
  maxEnemyLevel?: unknown;
  levelOverride?: unknown;
  darkSectorData?: unknown;
};

export interface RegionTranslation {
  regions: Record<string, RegionEntry>;
  dict: Record<string, string>;
}

let _translation: RegionTranslation | null = null;
const _localeDicts = new Map<string, Record<string, string>>();

/** DE region table plus the English dictionary; loaded once per process. */
export function loadRegionTranslation(): RegionTranslation {
  if (_translation) return _translation;
  try {
    const regions = readPepExport("ExportRegions");
    const dict = readPepDict("en");
    if (regions && dict) {
      _translation = { regions: regions as Record<string, RegionEntry>, dict };
      return _translation;
    }
    log.warn("region data missing from the bundled package");
  } catch (err) {
    log.warn("region data unreadable:", normalizeErrorMessage(err));
  }

  _translation = { regions: {}, dict: {} };
  return _translation;
}

function loadLocaleDict(code: string): Record<string, string> {
  const cached = _localeDicts.get(code);
  if (cached) return cached;

  let dict: Record<string, string> = {};
  try {
    const found = readPepDict(code);
    if (found) dict = found;
    else log.warn(`dict ${code} not shipped, using English`);
  } catch (err) {
    log.warn(`dict ${code} unavailable, using English:`, normalizeErrorMessage(err));
  }

  _localeDicts.set(code, dict);
  return dict;
}

/** Dictionary lookup; a plain (non key) string passes through unchanged. */
export function resolveDict(dict: Record<string, string>, value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  if (!value.startsWith("/")) return value;
  return dict[value] || null;
}

/** Same lookup in the player's game language, with English filling every hole. */
export function localizedDictValue(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  if (!value.startsWith("/")) return value;
  const locale = getGameLocale();
  if (locale !== DEFAULT_GAME_LOCALE) {
    const localized = loadLocaleDict(locale)[value];
    if (localized) return localized;
  }
  return loadRegionTranslation().dict[value] || null;
}

/** Key resolver; English from the region table by default, `localizedDictValue` for display. */
type DictResolver = (value: unknown) => string | null;

/** "Pacific (Earth)", or the raw id when DE has no entry for the node. */
export function nodeLabel(
  translation: RegionTranslation,
  nodeId: string,
  resolve: DictResolver = (v) => resolveDict(translation.dict, v),
): string {
  if (!nodeId) return "Unknown";
  const region = translation.regions[nodeId];
  const nodeName = resolve(region?.name) || nodeId;
  const systemName = resolve(region?.systemName) || "";
  return systemName ? `${nodeName} (${systemName})` : nodeName;
}

export function missionLabel(
  translation: RegionTranslation,
  region: RegionEntry | undefined,
  resolve: DictResolver = (v) => resolveDict(translation.dict, v),
): string {
  // Per-node mission name from DE's own data (localization dict values are
  // uppercase, e.g. "INFESTED SALVAGE"); truer than a hand-kept MT_ map.
  const resolved = resolve(region?.missionName);
  if (resolved) return titleCase(resolved);
  const mt = typeof region?.missionType === "string" ? region.missionType : "";
  if (mt.startsWith("MT_")) return titleCase(mt.slice(3).replace(/_/g, " "));
  return "Unknown";
}

export function factionLabel(faction: unknown): string {
  const fc = typeof faction === "string" ? faction : "";
  if (FACTION_LABELS[fc]) return FACTION_LABELS[fc];
  if (fc.startsWith("FC_")) return titleCase(fc.slice(3).replace(/_/g, " "));
  return "Unknown";
}

const FACTION_MESSAGE_KEYS = {
  grineer: "world.faction.grineer",
  corpus: "world.faction.corpus",
  infested: "world.faction.infested",
  corrupted: "world.faction.corrupted",
  orokin: "world.faction.orokin",
  sentient: "world.faction.sentient",
  murmur: "world.faction.murmur",
  narmer: "world.faction.narmer",
} as const;

/** Faction name in the app language for text shown to the user; the English
 *  payload value stays the key everywhere else. Unknown names pass through. */
export function factionDisplay(faction: string): string {
  const key =
    FACTION_MESSAGE_KEYS[faction.trim().toLowerCase() as keyof typeof FACTION_MESSAGE_KEYS];
  return key ? mainMessage(key, faction) : faction;
}
