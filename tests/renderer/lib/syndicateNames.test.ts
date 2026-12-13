import { describe, expect, it } from "vitest";

import { SYNDICATE_RANKS } from "../../../src/data/syndicateRanks.js";
import { syndicateName, syndicateRankTitle } from "../../../src/lib/syndicates/names.js";

describe("syndicateName", () => {
  it("translates by tag using the game's own names", () => {
    expect(syndicateName("es", "ZarimanSyndicate")).toBe("Los Inquebrantables");
    expect(syndicateName("es", "HexSyndicate")).toBe("Los Hex");
    expect(syndicateName("es", "EntratiLabSyndicate")).toBe("Cavia");
    expect(syndicateName("es", "SteelMeridianSyndicate")).toBe("Meridiano de Acero");
  });

  it("translates the English display names the world state uses", () => {
    expect(syndicateName("es", "The Holdfasts")).toBe("Los Inquebrantables");
    expect(syndicateName("es", "The Hex")).toBe("Los Hex");
    expect(syndicateName("es", "Ostrons")).toBe("Ostronita");
  });

  it("keeps English for English and for locales without data", () => {
    expect(syndicateName("en", "ZarimanSyndicate", "The Holdfasts")).toBe("The Holdfasts");
    expect(syndicateName("fr", "ZarimanSyndicate", "The Holdfasts")).toBe("The Holdfasts");
  });

  it("falls back to the given name, then the raw id, for unknown syndicates", () => {
    expect(syndicateName("es", "MysterySyndicate", "Mystery")).toBe("Mystery");
    expect(syndicateName("es", "MysterySyndicate")).toBe("MysterySyndicate");
  });

  it("covers every syndicate and every rank title in de, es and zh", () => {
    for (const locale of ["de", "es", "zh"] as const) {
      for (const meta of SYNDICATE_RANKS) {
        expect(syndicateName(locale, meta.tag, "")).not.toBe("");
        for (const title of meta.titles) {
          expect(syndicateRankTitle(locale, meta.tag, title.level, "")).not.toBe("");
        }
      }
    }
  });
});

describe("syndicateRankTitle", () => {
  it("translates a rank title", () => {
    expect(syndicateRankTitle("es", "ArbitersSyndicate", 2, "Authentic")).toBe("Auténtico");
  });

  it("keeps the English title when nothing is translated", () => {
    expect(syndicateRankTitle("en", "ArbitersSyndicate", 2, "Authentic")).toBe("Authentic");
    expect(syndicateRankTitle("es", "ArbitersSyndicate", 99, "Nope")).toBe("Nope");
  });
});
