// Turkish riven cards print the stat names DE's templates carry, with the percent
// sign leading the value ("%+95,4 Kritik Şans") and a seconds unit glued to it
// ("+4,5sn Kombo Süresi"). The riven text parser, grading and warframe.market
// vocabulary all speak the English stat names, so Turkish OCR text is rewritten to
// them before the English-tuned parser runs.

import { foldDiacritics } from "./textNormalize";

// Folded (diacritic-free, lowercase) Turkish stat phrases mapped to the English
// names the parser knows. Longer phrases first, so "Kritik Şans" wins over "Şans".
const TURKISH_RIVEN_PHRASES: ReadonlyArray<readonly [string, string]> = Object.freeze([
  ["fazladan kombo sayim sansi", "Additional Combo Count Chance"],
  ["sansla kombo sayisi kazanma", "Chance to Gain Combo Count"],
  ["agir saldiri verimliligi", "Heavy Attack Efficiency"],
  ["bitirici vurus hasari", "Finisher Damage"],
  ["yakin dovus hasari", "Melee Damage"],
  ["sarjor kapasitesi", "Magazine Capacity"],
  ["maksimum cephane", "Ammo Maximum"],
  ["doldurma hizi", "Reload Speed"],
  ["statu sansi", "Status Chance"],
  ["statu suresi", "Status Duration"],
  ["delip gecme", "Punch Through"],
  ["geri tepme", "Weapon Recoil"],
  ["mermi hizi", "Projectile Speed"],
  ["kombo suresi", "Combo Duration"],
  ["birinci kombo", "Initial Combo"],
  ["saldiri hizi", "Attack Speed"],
  ["coklu atis", "Multishot"],
  ["atis hizi", "Fire Rate"],
  ["kritik sans", "Critical Chance"],
  ["kritik hasar", "Critical Damage"],
  ["elektrik", "Electricity"],
  ["toksin", "Toxin"],
  ["menzil", "Range"],
  ["hasar", "Damage"],
  ["zoom", "Zoom"],
  ["darbe", "Impact"],
  ["delme", "Puncture"],
  ["kesme", "Slash"],
  ["buz", "Cold"],
  ["ates", "Heat"],
]);

const SLIDE_ATTACK_LEAD = /\bkayarak\b.*?\bsaldirilar\b/g;
const SLIDE_ATTACK_NAME = /\bkritik\s+sansi(?:\s+birikir)?\b/g;
const FACTION_LEAD = /\b(grineer|corpus|infested)\s*['\u2019`]?\s*[ae]\b/g;
const FACTION_TAIL = /\bhasar(?:\s+verir)?\s*$/;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** "+%95,4", "%+95,4" and "%95,4" become the English "+95,4%" spelling. */
function normalizeTurkishValues(text: string): string {
  return text
    .replace(/%\s*([+-])\s*(\d+(?:[.,]\d+)?)/g, "$1$2%")
    .replace(/([+-])\s*%\s*(\d+(?:[.,]\d+)?)/g, "$1$2%")
    .replace(/%\s*(\d+(?:[.,]\d+)?)/g, "$1%")
    .replace(/(\d+(?:[.,]\d+)?)\s*sn\b/gi, "$1");
}

function translateLine(line: string): string {
  let out = foldDiacritics(line).toLowerCase();

  let factionSeen = false;
  out = out.replace(FACTION_LEAD, (_match, faction: string) => {
    factionSeen = true;
    return `Damage to ${faction.charAt(0).toUpperCase()}${faction.slice(1)}`;
  });
  // "Grineer'a +55,2% Hasar verir" already named the faction; the tail would read as Damage.
  if (factionSeen) out = out.replace(FACTION_TAIL, "");
  out = out
    .replace(SLIDE_ATTACK_LEAD, " ")
    .replace(SLIDE_ATTACK_NAME, "Critical Chance for Slide Attack");
  for (const [turkish, english] of TURKISH_RIVEN_PHRASES) {
    out = out.replace(new RegExp(`\\b${escapeRegExp(turkish)}\\b`, "g"), english);
  }
  return out.replace(/\s+/g, " ").trim();
}

/** Rewrites Turkish riven OCR text into the English stat vocabulary. */
export function translateTurkishRivenText(text: string): string {
  return normalizeTurkishValues(text).split(/\r?\n/).map(translateLine).join("\n");
}
