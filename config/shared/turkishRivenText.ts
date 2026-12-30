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
// OCR drops or swaps letters in "Grineer'a" ("Glneer'a"); the faction word is long
// enough to keep a loose pattern unambiguous.
const FACTION_LEAD = /\b(g\w{0,4}neer|corpus|infested)\s*['\u2019`]?\s*[ae]\b/g;
const FACTION_TAIL = /\bhasar(?:\s+verir)?\s*$/;

interface Token {
  raw: string;
  /** Letters-only lowercase form; empty for values and already-translated tokens. */
  word: string;
}

/** "+%95,4", "%+95,4" and "%95,4" become the English "+95,4%" spelling. */
function normalizeTurkishValues(text: string): string {
  return text
    .replace(/%\s*([+-])\s*(\d+(?:[.,]\d+)?)/g, "$1$2%")
    .replace(/([+-])\s*%\s*(\d+(?:[.,]\d+)?)/g, "$1$2%")
    .replace(/%\s*(\d+(?:[.,]\d+)?)/g, "$1%")
    .replace(/(\d+(?:[.,]\d+)?)\s*sn\b/gi, "$1");
}

function tokenize(line: string): Token[] {
  return (
    line
      // A card line can glue the value to the name ("+95,4%Kritik Şans").
      .replace(/([0-9%])([a-z])/g, "$1 $2")
      .split(/\s+/)
      .filter(Boolean)
      .map((raw) => {
        const word = raw.replace(/^[^a-z]+/, "").replace(/[^a-z]+$/, "");
        // Values ("%+112,9", "x1,53"), numbers and mixed tokens never name a stat.
        const eligible = /^[a-z]+$/.test(word) && !/[0-9%,]/.test(raw);
        return { raw, word: eligible ? word : "" };
      })
  );
}

function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    for (let j = 1; j <= b.length; j += 1) {
      cur.push(
        Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)),
      );
    }
    prev = cur;
  }
  return prev[b.length];
}

function matchesPhraseAt(
  tokens: Token[],
  start: number,
  phraseWords: string[],
  allowSlip: boolean,
): boolean {
  let slips = 0;
  for (let j = 0; j < phraseWords.length; j += 1) {
    const word = tokens[start + j]?.word;
    if (!word) return false;
    const target = phraseWords[j];
    if (word === target) continue;
    if (!allowSlip) return false;
    // OCR commonly reads the dotless ı as l or i ("Statu Sansl").
    if (editDistance(word, target) === 1 && Math.min(word.length, target.length) >= 5) {
      slips += 1;
      if (slips > 1) return false;
      continue;
    }
    return false;
  }
  return true;
}

function translatePhrases(text: string): string {
  let tokens = tokenize(text);
  // Exact pass first over every phrase, then one eased pass for single letter slips.
  for (const allowSlip of [false, true]) {
    for (const [turkish, english] of TURKISH_RIVEN_PHRASES) {
      const words = turkish.split(" ");
      let i = 0;
      while (i <= tokens.length - words.length) {
        if (matchesPhraseAt(tokens, i, words, allowSlip)) {
          tokens = [
            ...tokens.slice(0, i),
            { raw: english, word: "" },
            ...tokens.slice(i + words.length),
          ];
          i += 1;
        } else {
          i += 1;
        }
      }
    }
  }
  return tokens.map((token) => token.raw).join(" ");
}

function translateLine(line: string): string {
  let out = foldDiacritics(line).toLowerCase();

  let factionSeen = false;
  out = out.replace(FACTION_LEAD, (_match, faction: string) => {
    factionSeen = true;
    const name = faction === "corpus" ? "Corpus" : faction === "infested" ? "Infested" : "Grineer";
    return `Damage to ${name}`;
  });
  // "Grineer'a +55,2% Hasar verir" already named the faction; the tail would read as Damage.
  if (factionSeen) out = out.replace(FACTION_TAIL, "");
  out = out
    .replace(SLIDE_ATTACK_LEAD, " ")
    .replace(SLIDE_ATTACK_NAME, "Critical Chance for Slide Attack");
  return translatePhrases(out).replace(/\s+/g, " ").trim();
}

/** Rewrites Turkish riven OCR text into the English stat vocabulary. */
export function translateTurkishRivenText(text: string): string {
  return normalizeTurkishValues(text).split(/\r?\n/).map(translateLine).join("\n");
}
