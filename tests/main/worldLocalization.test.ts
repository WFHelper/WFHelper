import { afterEach, describe, expect, it } from "vitest";

import { buildScheduleEntries } from "../../services/arbiSchedule";
import { DEFAULT_GAME_LOCALE, setGameLocale } from "../../services/gameLocale";
import { loadRegionTranslation } from "../../services/regionNames";
import * as parser from "../../services/worldStateParser";

interface Parsed {
  fissures: Array<{
    missionType: string;
    node: string;
    missionTypeDisplay: string;
    nodeDisplay: string;
  }>;
  invasions: Array<{
    node: string;
    attacker: {
      faction: string;
      reward: {
        countedItems: Array<{ count: number; type: string; typeDisplay: string }>;
      };
    };
  }>;
  bounties: Array<{ jobs: Array<{ type: string }> }>;
  voidTrader: { location: string; locationDisplay?: string } | null;
}
const parse = (raw: object) =>
  parser.parseRaw(raw as Parameters<typeof parser.parseRaw>[0]) as unknown as Parsed;

const future = { $date: { $numberLong: String(Date.now() + 3_600_000) } };

afterEach(() => {
  setGameLocale(DEFAULT_GAME_LOCALE);
});

describe("world labels follow the game language", () => {
  it("localizes arbitration node and mission", () => {
    setGameLocale("es");
    const [entry] = buildScheduleEntries(
      [{ epoch: 1751980800, nodeId: "SolNode149" }],
      loadRegionTranslation(),
    );
    expect(entry.node).toBe("Casta (Ceres)");
    expect(entry.mission).toBe("Defensa");
  });

  it("localizes invasion nodes", () => {
    setGameLocale("es");
    const { invasions } = parse({
      Invasions: [
        {
          _id: { $oid: "a" },
          Node: "SolNode23",
          Faction: "FC_GRINEER",
          DefenderFaction: "FC_CORPUS",
          Goal: 10,
          Count: 1,
        },
      ],
    });
    expect(invasions[0].node).toBe("Citerea, Venus");
  });

  it("localizes invasion rewards but keeps the English name and faction", () => {
    setGameLocale("es");
    const { invasions } = parse({
      Invasions: [
        {
          _id: { $oid: "b" },
          Node: "SolNode23",
          Faction: "FC_GRINEER",
          DefenderFaction: "FC_CORPUS",
          Goal: 10,
          Count: 1,
          AttackerReward: {
            countedItems: [{ ItemType: "/Lotus/Types/Items/Research/ChemComponent", ItemCount: 3 }],
          },
        },
      ],
    });
    const [item] = invasions[0].attacker.reward.countedItems;
    expect(item.type).toBe("Detonite Injector");
    expect(item.typeDisplay).toBe("Inyector de Detonite");
    expect(item.count).toBe(3);
    expect(invasions[0].attacker.faction).toBe("Grineer");
  });

  it("keeps fissure matching fields English and adds display fields", () => {
    setGameLocale("es");
    const { fissures } = parse({
      ActiveMissions: [
        { Node: "SolNode149", MissionType: "MT_DEFENSE", Modifier: "VoidT1", Expiry: future },
      ],
    });
    expect(fissures[0].missionType).toBe("Defense");
    expect(fissures[0].node).toBe("Casta, Ceres");
    expect(fissures[0].missionTypeDisplay).toBe("Defensa");
    expect(fissures[0].nodeDisplay).toBe("Casta, Ceres");
  });

  it("localizes bounty job names from ExportBounties", () => {
    setGameLocale("es");
    const { bounties } = parse({
      SyndicateMissions: [
        {
          Tag: "CetusSyndicate",
          Expiry: future,
          Jobs: [{ jobType: "/Lotus/Types/Gameplay/Eidolon/Jobs/AttritionBountyExt" }],
        },
      ],
    });
    expect(bounties[0].jobs[0].type).toBe("Devasta Al Enemigo");
  });

  it("keeps English bounty slug when game language is English", () => {
    const { bounties } = parse({
      SyndicateMissions: [
        {
          Tag: "CetusSyndicate",
          Expiry: future,
          Jobs: [{ jobType: "/Lotus/Types/Gameplay/Eidolon/Jobs/AttritionBountyExt" }],
        },
      ],
    });
    expect(bounties[0].jobs[0].type).toBe("Attrition Bounty");
  });
});

describe("seed bounties follow the game language", () => {
  const cycle = {
    bounties: {
      ZarimanSyndicate: [
        {
          node: "SolNode235",
          challenge: "/Lotus/Types/Challenges/Zariman/ZarimanKillAsOperatorEasyChallenge",
        },
      ],
      HexSyndicate: [
        {
          node: "SolNode858",
          challenge: "/Lotus/Types/Challenges/Vania/VaniaDestroyBackpacksEasy",
          ally: "/Lotus/Types/Gameplay/1999Wf/ProtoframeAllies/AmirAllyAgent",
        },
      ],
    },
  };
  type Job = { type: string; typeDisplay?: string; challengeDesc?: string; challengeDescDisplay?: string };
  const jobs = () =>
    (parser.parseBountyCycleBounties(cycle) as Array<{ jobs: Job[] }>).map((b) => b.jobs[0]);

  it("keeps English values and adds Spanish display fields", () => {
    setGameLocale("es");
    const [zariman, hex] = jobs();
    expect(zariman.challengeDesc).toBe("Kill 10 enemies as Operator");
    expect(zariman.challengeDescDisplay).toBe("Mata 10 enemigos siendo el operador");
    expect(zariman.typeDisplay).toBeTruthy();
    expect(zariman.typeDisplay).not.toBe(zariman.type);
    expect(hex.challengeDescDisplay).toContain("Destruye 3 mochilas");
    expect(hex.challengeDescDisplay).not.toContain("|");
  });

  it("repeats English display values when the game is in English", () => {
    const [zariman] = jobs();
    expect(zariman.challengeDescDisplay).toBe(zariman.challengeDesc);
    expect(zariman.typeDisplay).toBe(zariman.type);
  });

  it("capitalises the Narmer suffix", () => {
    setGameLocale("es");
    const { bounties } = parse({
      SyndicateMissions: [
        {
          Tag: "CetusSyndicate",
          Expiry: future,
          Jobs: [{ jobType: "/Lotus/Types/Gameplay/Eidolon/Jobs/Narmer/ReclamationBountyTheft" }],
        },
      ],
    });
    expect(bounties[0].jobs[0].type).toMatch(/\(Narmer\)$/);
  });

  it("localizes Baro's relay", () => {
    setGameLocale("es");
    const { voidTrader } = parse({ VoidTraders: [{ Node: "SaturnHUB", Manifest: [] }] });
    expect(voidTrader?.location).toBe("Kronia Relay (Saturn)");
    expect(voidTrader?.locationDisplay).toBe("Repetidor Kronia (Saturno)");
  });
});
