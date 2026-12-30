import { describe, expect, it } from "vitest";
import {
  expandLocalizedAliases,
  matchSingleRewardTextDetailed,
  rankRewardCandidatesDetailed,
  toCanonicalItem,
} from "../../services/rewardScannerMatch";

// Names are the real src/data/itemNames/es.json strings (pattern "Plano de |ITEM|").
const ITEMS = [
  {
    name: "Braton Prime Stock",
    uniqueName: "/braton/stock",
    displayName: "Culata de Braton Prime",
  },
  {
    name: "Trumna Prime Blueprint",
    uniqueName: "/trumna/bp",
    displayName: "Plano de Trumna Prime",
  },
  { name: "Forma Blueprint", uniqueName: "/forma/bp", displayName: "Plano de Forma" },
  {
    name: "Caliban Prime Neuroptics Blueprint",
    uniqueName: "/caliban/neuro",
    displayName: "Plano de Neurópticas de Caliban Prime",
  },
  {
    name: "Nautilus Prime Systems",
    uniqueName: "/nautilus/sys",
    displayName: "Sistemas de Nautilus Prime",
  },
  {
    name: "Wukong Prime Chassis",
    uniqueName: "/wukong/chassis",
    displayName: "Chasis de Wukong Prime",
  },
];

const POOL = expandLocalizedAliases(ITEMS);

function resolve(text: string) {
  const ranked = rankRewardCandidatesDetailed(text, POOL, 3);
  return ranked[0].item ? toCanonicalItem(ranked[0].item) : null;
}

describe("localized reward matching", () => {
  it("adds one alias per localized name and none for English-only items", () => {
    expect(POOL).toHaveLength(ITEMS.length * 2);
    expect(expandLocalizedAliases([{ name: "Forma Blueprint" }])).toHaveLength(1);
  });

  it("resolves a Spanish part name to the canonical English item", () => {
    const item = resolve("Culata de Braton Prime");
    expect(item?.name).toBe("Braton Prime Stock");
    expect(item?.uniqueName).toBe("/braton/stock");
  });

  it("resolves accented names with and without the accent", () => {
    expect(resolve("Plano de Neurópticas de Caliban Prime")?.name).toBe(
      "Caliban Prime Neuroptics Blueprint",
    );
    expect(resolve("Plano de Neuropticas de Caliban Prime")?.name).toBe(
      "Caliban Prime Neuroptics Blueprint",
    );
  });

  it("survives typical OCR confusions in Spanish text", () => {
    expect(resolve("PIano de Trumna Prime")?.uniqueName).toBe("/trumna/bp");
    expect(resolve("Plano de Forma")?.name).toBe("Forma Blueprint");
    expect(resolve("Sistemas de Nautilus Prirne")?.name).toBe("Nautilus Prime Systems");
    expect(resolve("Chasis de Wukong Prime")?.name).toBe("Wukong Prime Chassis");
  });

  it("matches the alias through the single-text matcher too", () => {
    const result = matchSingleRewardTextDetailed("Sistemas de Nautilus Prime", POOL);
    expect(result.item && toCanonicalItem(result.item).name).toBe("Nautilus Prime Systems");
  });

  it("keeps English reads working against the same pool", () => {
    expect(resolve("Trumna Prime Blueprint")?.name).toBe("Trumna Prime Blueprint");
  });

  it("returns canonical items untouched", () => {
    expect(toCanonicalItem(ITEMS[0])).toBe(ITEMS[0]);
  });
});
