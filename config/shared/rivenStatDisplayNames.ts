// Attack speed shares the fire-rate tag, so melee callers must opt into its label.

const STAT_TAG_TO_DISPLAY_NAME: Record<string, string> = {
  WeaponCritChanceMod: "Critical Chance",
  WeaponCritDamageMod: "Critical Damage",
  WeaponFireIterationsMod: "Multishot",
  WeaponFireRateMod: "Fire Rate",
  WeaponDamageAmountMod: "Damage",
  WeaponMeleeDamageMod: "Melee Damage",
  WeaponReloadSpeedMod: "Reload Speed",
  WeaponStunChanceMod: "Status Chance",
  WeaponProcTimeMod: "Status Duration",
  WeaponPunctureDepthMod: "Punch Through",
  WeaponClipMaxMod: "Magazine Capacity",
  WeaponAmmoMaxMod: "Ammo Maximum",
  WeaponRecoilReductionMod: "Weapon Recoil",
  WeaponZoomFovMod: "Zoom",
  WeaponProjectileSpeedMod: "Projectile Speed",
  WeaponImpactDamageMod: "Impact",
  WeaponArmorPiercingDamageMod: "Puncture",
  WeaponSlashDamageMod: "Slash",
  WeaponFreezeDamageMod: "Cold",
  WeaponFireDamageMod: "Heat",
  WeaponElectricityDamageMod: "Electricity",
  WeaponToxinDamageMod: "Toxin",
  WeaponFactionDamageGrineer: "Damage to Grineer",
  WeaponFactionDamageCorpus: "Damage to Corpus",
  WeaponFactionDamageInfested: "Damage to Infested",
  WeaponMeleeRangeIncMod: "Range",
  ComboDurationMod: "Combo Duration",
  SlideAttackCritChanceMod: "Slide Attack",
  WeaponMeleeFinisherDamageMod: "Finisher Damage",
  WeaponMeleeComboEfficiencyMod: "Heavy Attack Efficiency",
  WeaponMeleeComboInitialBonusMod: "Initial Combo",
  WeaponMeleeComboPointsOnHitMod: "Chance to Gain Combo Count",
  WeaponMeleeComboBonusOnHitMod: "Additional Combo Count Chance",
};

// DE's own stat strings for each riven tag ("|val|% de multidisparo"), keyed in the
// itemNames dictionaries. Presentation only: English stays the matching vocabulary.
const STAT_TAG_TO_LOC_TAG: Record<string, string> = {
  WeaponCritChanceMod: "/Lotus/Language/Upgrades/WeaponCritChance",
  WeaponCritDamageMod: "/Lotus/Language/Upgrades/WeaponCritDamage",
  WeaponFireIterationsMod: "/Lotus/Language/Upgrades/WeaponMultishotModDesc",
  WeaponFireRateMod: "/Lotus/Language/Upgrades/FireRateModDesc",
  WeaponDamageAmountMod: "/Lotus/Language/Upgrades/WeaponDamageModDesc",
  WeaponMeleeDamageMod: "/Lotus/Language/Upgrades/MeleeDamageBuffDesc",
  WeaponReloadSpeedMod: "/Lotus/Language/Upgrades/WeaponReloadSpeedModDesc",
  WeaponStunChanceMod: "/Lotus/Language/Upgrades/StatusChance",
  WeaponProcTimeMod: "/Lotus/Language/Upgrades/WeaponProcTimeModDesc",
  WeaponPunctureDepthMod: "/Lotus/Language/Upgrades/WeaponPunctureDepthModDesc",
  WeaponClipMaxMod: "/Lotus/Language/Upgrades/WeaponClipMaxModDesc",
  WeaponAmmoMaxMod: "/Lotus/Language/Upgrades/WeaponMaxAmmoModDesc",
  WeaponRecoilReductionMod: "/Lotus/Language/Upgrades/WeaponRecoilModDesc",
  WeaponZoomFovMod: "/Lotus/Language/Upgrades/WeaponZoomModDesc",
  WeaponProjectileSpeedMod: "/Lotus/Language/Upgrades/WeaponProjectileSpeedModDesc",
  WeaponImpactDamageMod: "/Lotus/Language/Upgrades/WeaponImpactDamage",
  WeaponArmorPiercingDamageMod: "/Lotus/Language/Upgrades/WeaponPunctureDamage",
  WeaponSlashDamageMod: "/Lotus/Language/Upgrades/WeaponSlashDamage",
  WeaponFreezeDamageMod: "/Lotus/Language/Upgrades/WeaponFreezeDamage",
  WeaponFireDamageMod: "/Lotus/Language/Upgrades/WeaponFireDamage",
  WeaponElectricityDamageMod: "/Lotus/Language/Upgrades/WeaponElectricityDamage",
  WeaponToxinDamageMod: "/Lotus/Language/Upgrades/WeaponPoisonDamage",
  WeaponFactionDamageGrineer: "/Lotus/Language/Upgrades/WeaponFactionDamageGrineerDesc",
  WeaponFactionDamageCorpus: "/Lotus/Language/Upgrades/WeaponFactionDamageCorpusDesc",
  WeaponFactionDamageInfested: "/Lotus/Language/Upgrades/WeaponFactionDamageInfestedDesc",
  WeaponMeleeRangeIncMod: "/Lotus/Language/Upgrades/WeaponRangeModDesc",
  ComboDurationMod: "/Lotus/Language/Upgrades/ComboDurationSimpleModDesc",
  SlideAttackCritChanceMod: "/Lotus/Language/Upgrades/SlideAttackCritChanceModDesc",
  WeaponMeleeFinisherDamageMod: "/Lotus/Language/Upgrades/WeaponMeleeFinisherDmgModDesc",
  WeaponMeleeComboEfficiencyMod: "/Lotus/Language/Upgrades/WeaponMeleeComboUsageEfficiency",
  WeaponMeleeComboInitialBonusMod: "/Lotus/Language/Upgrades/ComboInitialBonusModDesc",
  WeaponMeleeComboPointsOnHitMod: "/Lotus/Language/Upgrades/ComboPointsMissOnHitMod",
  WeaponMeleeComboBonusOnHitMod: "/Lotus/Language/Upgrades/MeleeComboGainExtraChance",
};

const MELEE_ATTACK_SPEED_LOC_TAG = "/Lotus/Language/Upgrades/WeaponMeleeAttackSpeed";

/** `/Lotus/Language/...` key of the stat's DE string, or null when the tag has none. */
export function statTagToLocTag(tag: string, melee = false): string | null {
  if (melee && tag === "WeaponFireRateMod") return MELEE_ATTACK_SPEED_LOC_TAG;
  return STAT_TAG_TO_LOC_TAG[tag] ?? null;
}

/** Resolves an upgrade tag to its display label. */
export function statTagToDisplayName(tag: string, melee = false): string {
  if (melee && tag === "WeaponFireRateMod") return "Attack Speed";
  return STAT_TAG_TO_DISPLAY_NAME[tag] ?? tag;
}
