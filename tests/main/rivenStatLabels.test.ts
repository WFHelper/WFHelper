import { afterEach, describe, expect, it } from "vitest";

import { statTagToDisplayName } from "../../config/shared/rivenStatDisplayNames";
import { setGameLocale } from "../../services/gameLocale";
import {
  localizedStatLabel,
  statLabelFromTemplate,
  turkishStatLabelFromTemplate,
} from "../../services/rivenStatLabels";

describe("riven stat labels", () => {
  afterEach(() => {
    setGameLocale("en");
  });

  it("cuts a DE value template down to the stat noun", () => {
    expect(statLabelFromTemplate("|val|% de multidisparo")).toBe("Multidisparo");
    expect(statLabelFromTemplate("|val| de daño a los grineer")).toBe("Daño a los grineer");
    expect(statLabelFromTemplate("|val|s duración de combo")).toBe("Duración de combo");
    expect(statLabelFromTemplate("|val|% de <DT_FIRE_COLOR>calor")).toBe("Calor");
    expect(statLabelFromTemplate("|val|% retroceso")).toBe("Retroceso");
    expect(statLabelFromTemplate("|val|%")).toBeNull();
  });

  it("returns null in English", () => {
    expect(localizedStatLabel("WeaponFireIterationsMod")).toBeNull();
  });

  it("localizes every English riven stat in Spanish without touching the English name", () => {
    setGameLocale("es");
    expect(localizedStatLabel("WeaponFireIterationsMod")).toBe("Multidisparo");
    expect(localizedStatLabel("WeaponCritChanceMod")).toBe("Probabilidad crítica");
    expect(localizedStatLabel("WeaponFireRateMod")).toBe("Cadencia de fuego");
    expect(localizedStatLabel("WeaponFireRateMod", true)).toBe("Velocidad de ataque");
    expect(localizedStatLabel("WeaponFireDamageMod")).toBe("Calor");
    expect(localizedStatLabel("WeaponFactionDamageGrineer")).toBe("Daño a los grineer");
    expect(localizedStatLabel("NotAStat")).toBeNull();
    expect(statTagToDisplayName("WeaponFireIterationsMod")).toBe("Multishot");
  });

  it("cuts a Turkish value template down to the stat noun", () => {
    expect(turkishStatLabelFromTemplate("%|val| Kritik Şans")).toBe("Kritik Şans");
    expect(turkishStatLabelFromTemplate("|val|sn Kombo Süresi")).toBe("Kombo Süresi");
    expect(turkishStatLabelFromTemplate("%|val| <DT_FIRE_COLOR>Ateş")).toBe("Ateş");
    expect(turkishStatLabelFromTemplate("Grineer'a |val| Hasar verir")).toBe("Grineer'a Hasar");
    expect(turkishStatLabelFromTemplate("%|val|")).toBeNull();
  });

  it("localizes every English riven stat in Turkish without touching the English name", () => {
    setGameLocale("tr");
    expect(localizedStatLabel("WeaponCritChanceMod")).toBe("Kritik Şans");
    expect(localizedStatLabel("WeaponCritDamageMod")).toBe("Kritik Hasar");
    expect(localizedStatLabel("WeaponFireIterationsMod")).toBe("Çoklu Atış");
    expect(localizedStatLabel("WeaponFireRateMod")).toBe("Atış Hızı");
    expect(localizedStatLabel("WeaponFireRateMod", true)).toBe("Saldırı Hızı");
    expect(localizedStatLabel("WeaponFireDamageMod")).toBe("Ateş");
    expect(localizedStatLabel("WeaponFactionDamageGrineer")).toBe("Grineer'a Hasar");
    expect(localizedStatLabel("ComboDurationMod")).toBe("Kombo Süresi");
    expect(localizedStatLabel("SlideAttackCritChanceMod")).toBe("Kayarak Saldırı Kritik Şansı");
    expect(localizedStatLabel("NotAStat")).toBeNull();
    expect(statTagToDisplayName("WeaponFireIterationsMod")).toBe("Multishot");
  });

  it("covers every tag the English table knows", () => {
    setGameLocale("es");
    const tags = [
      "WeaponCritChanceMod",
      "WeaponCritDamageMod",
      "WeaponFireIterationsMod",
      "WeaponFireRateMod",
      "WeaponDamageAmountMod",
      "WeaponMeleeDamageMod",
      "WeaponReloadSpeedMod",
      "WeaponStunChanceMod",
      "WeaponProcTimeMod",
      "WeaponPunctureDepthMod",
      "WeaponClipMaxMod",
      "WeaponAmmoMaxMod",
      "WeaponRecoilReductionMod",
      "WeaponZoomFovMod",
      "WeaponProjectileSpeedMod",
      "WeaponImpactDamageMod",
      "WeaponArmorPiercingDamageMod",
      "WeaponSlashDamageMod",
      "WeaponFreezeDamageMod",
      "WeaponFireDamageMod",
      "WeaponElectricityDamageMod",
      "WeaponToxinDamageMod",
      "WeaponFactionDamageGrineer",
      "WeaponFactionDamageCorpus",
      "WeaponFactionDamageInfested",
      "WeaponMeleeRangeIncMod",
      "ComboDurationMod",
      "SlideAttackCritChanceMod",
      "WeaponMeleeFinisherDamageMod",
      "WeaponMeleeComboEfficiencyMod",
      "WeaponMeleeComboInitialBonusMod",
      "WeaponMeleeComboPointsOnHitMod",
      "WeaponMeleeComboBonusOnHitMod",
    ];
    for (const tag of tags) expect(localizedStatLabel(tag), tag).toBeTruthy();
  });

  it("covers every English riven stat in Turkish with no template leftovers", () => {
    setGameLocale("tr");
    const tags = [
      "WeaponCritChanceMod",
      "WeaponCritDamageMod",
      "WeaponFireIterationsMod",
      "WeaponFireRateMod",
      "WeaponDamageAmountMod",
      "WeaponMeleeDamageMod",
      "WeaponReloadSpeedMod",
      "WeaponStunChanceMod",
      "WeaponProcTimeMod",
      "WeaponPunctureDepthMod",
      "WeaponClipMaxMod",
      "WeaponAmmoMaxMod",
      "WeaponRecoilReductionMod",
      "WeaponZoomFovMod",
      "WeaponProjectileSpeedMod",
      "WeaponImpactDamageMod",
      "WeaponArmorPiercingDamageMod",
      "WeaponSlashDamageMod",
      "WeaponFreezeDamageMod",
      "WeaponFireDamageMod",
      "WeaponElectricityDamageMod",
      "WeaponToxinDamageMod",
      "WeaponFactionDamageGrineer",
      "WeaponFactionDamageCorpus",
      "WeaponFactionDamageInfested",
      "WeaponMeleeRangeIncMod",
      "ComboDurationMod",
      "SlideAttackCritChanceMod",
      "WeaponMeleeFinisherDamageMod",
      "WeaponMeleeComboEfficiencyMod",
      "WeaponMeleeComboInitialBonusMod",
      "WeaponMeleeComboPointsOnHitMod",
      "WeaponMeleeComboBonusOnHitMod",
    ];
    for (const tag of tags) {
      const label = localizedStatLabel(tag);
      expect(label, tag).toBeTruthy();
      expect(label, tag).not.toMatch(/[|%<>]/);
    }
    expect(localizedStatLabel("WeaponFireRateMod", true)).toBe("Saldırı Hızı");
  });
});
