import { afterAll, describe, expect, it } from "vitest";
import { normalizeForSearch } from "../../config/shared/textNormalize";
import { setGameLocale } from "../../services/gameLocale";
import * as itemDb from "../../services/itemDatabase";
import * as relicService from "../../services/relicService";
import {
  expandLocalizedAliases,
  matchSingleRewardTextDetailed,
  rankRewardCandidatesDetailed,
  toCanonicalItem,
} from "../../services/rewardScannerMatch";

// Real src/data/itemNames/tr.json strings for relic reward items.
const ITEMS = [
  {
    name: "Volt Prime Chassis Blueprint",
    uniqueName: "/volt/chassis",
    displayName: "Volt Prime Gövde",
  },
  {
    name: "Volt Prime Neuroptics Blueprint",
    uniqueName: "/volt/neuro",
    displayName: "Volt Prime Nöroptikleri",
  },
  {
    name: "Volt Prime Systems Blueprint",
    uniqueName: "/volt/sys",
    displayName: "Volt Prime Sistemleri",
  },
  { name: "Afentis Prime Blade", uniqueName: "/afentis/blade", displayName: "Afentis Prime Bıçak" },
  { name: "Forma Blueprint", uniqueName: "/forma/bp", displayName: "Forma Kalıp" },
  { name: "2X Forma Blueprint", uniqueName: "/forma/bp2", displayName: "Forma Kalıp" },
  {
    name: "Ayatan Amber Star",
    uniqueName: "/ayatan/amber",
    displayName: "Kehribar Ayatan Yıldızı",
  },
];

const POOL = expandLocalizedAliases(ITEMS);

function resolve(text: string) {
  const ranked = rankRewardCandidatesDetailed(text, POOL, 3);
  return ranked[0].item ? toCanonicalItem(ranked[0].item) : null;
}

describe("Turkish text normalization", () => {
  it("folds the dotted and dotless i and all Turkish diacritics", () => {
    expect(normalizeForSearch("Bıçak")).toBe("bicak");
    expect(normalizeForSearch("BİÇAK")).toBe("bicak");
    expect(normalizeForSearch("Işık")).toBe("isik");
    expect(normalizeForSearch("Kritik Şans")).toBe("kritik sans");
    expect(normalizeForSearch("Gövde")).toBe("govde");
    expect(normalizeForSearch("Nöroptikleri")).toBe("noroptikleri");
  });

  it("keeps English text unchanged", () => {
    expect(normalizeForSearch("Critical Chance")).toBe("critical chance");
    expect(normalizeForSearch("Impact")).toBe("impact");
  });
});

describe("Turkish reward matching", () => {
  it("adds one Turkish alias per localized name", () => {
    expect(POOL).toHaveLength(ITEMS.length * 2);
  });

  it("resolves Turkish warframe part names to the English item", () => {
    expect(resolve("Volt Prime Gövde")?.name).toBe("Volt Prime Chassis Blueprint");
    expect(resolve("Volt Prime Nöroptikleri")?.name).toBe("Volt Prime Neuroptics Blueprint");
    expect(resolve("Volt Prime Sistemleri")?.name).toBe("Volt Prime Systems Blueprint");
    expect(resolve("Afentis Prime Bıçak")?.name).toBe("Afentis Prime Blade");
    expect(resolve("Kehribar Ayatan Yıldızı")?.name).toBe("Ayatan Amber Star");
  });

  it("survives OCR dropping or mangling Turkish diacritics", () => {
    expect(resolve("Volt Prime Govde")?.name).toBe("Volt Prime Chassis Blueprint");
    expect(resolve("Volt Prime Noroptikleri")?.name).toBe("Volt Prime Neuroptics Blueprint");
    expect(resolve("Afentis Prime Bicak")?.name).toBe("Afentis Prime Blade");
    expect(resolve("Afentis Prime Bıcak")?.name).toBe("Afentis Prime Blade");
    expect(resolve("Kehribar Ayatan Yildizi")?.name).toBe("Ayatan Amber Star");
  });

  it("keeps the doubled reward apart from the single one", () => {
    expect(resolve("2 X Forma Kalıp")?.name).toBe("2X Forma Blueprint");
    expect(resolve("Forma Kalıp")?.name).toBe("Forma Blueprint");
    expect(resolve("Forma Kalip")?.name).toBe("Forma Blueprint");
  });

  it("matches Turkish names through the single-text matcher too", () => {
    const result = matchSingleRewardTextDetailed("Volt Prime Govde", POOL);
    expect(result.item && toCanonicalItem(result.item).name).toBe("Volt Prime Chassis Blueprint");
  });

  it("keeps English reads working against the same pool", () => {
    expect(resolve("Volt Prime Chassis Blueprint")?.name).toBe("Volt Prime Chassis Blueprint");
  });
});

describe("Turkish game language with the real item data", () => {
  afterAll(() => {
    setGameLocale("en");
  });

  it("localizes the relic reward pool to Turkish", () => {
    itemDb.buildDatabase();
    setGameLocale("tr");
    const items = relicService.getRelicRewardItems();
    const byName = new Map(items.map((item) => [item.name, item]));
    const display = (name: string) =>
      (byName.get(name) as { displayName?: string } | undefined)?.displayName;

    expect(items.length).toBeGreaterThan(500);
    expect(display("Volt Prime Chassis Blueprint")).toBe("Volt Prime Gövde");
    expect(display("Volt Prime Neuroptics Blueprint")).toBe("Volt Prime Nöroptikleri");
    expect(display("Afentis Prime Blade")).toBe("Afentis Prime Bıçak");
    expect(display("2X Forma Blueprint")).toBe("Forma Kalıp");
    const localized = items.filter(
      (item) => typeof (item as { displayName?: string }).displayName === "string",
    );
    expect(localized.length / items.length).toBeGreaterThan(0.9);
  });
});
