// Builds src/data/syndicateNames.json: syndicate names and rank titles per game
// language, read from DE's own export tables and dictionaries so no one has to
// translate them by hand. English is left out, the app already carries it.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");
const pepDir = path.join(repoRoot, "node_modules", "warframe-public-export-plus");
const LOCALES = ["de", "es", "zh"];

const L = "/Lotus/Language/";
// ExportSyndicates names some of these through a key the dictionary renders as
// a bare word ("Hex"); the 1999 quest title is the one that carries the article.
const NAME_OVERRIDES = {
  HexSyndicate: `${L}1999Quest/QuestTitle`,
  EntratiSyndicate: `${L}InfestedMicroplanet/EntratiSyndicateName`,
  NecraloidSyndicate: `${L}InfestedMicroplanet/NecraloidSyndicateName`,
  EntratiLabSyndicate: `${L}EntratiLab/EntratiGeneral/EntratiLabSyndicateName`,
  SolarisSyndicate: `${L}Syndicates/SolarisSecretName`,
  CetusSyndicate: `${L}Syndicates/CetusName`,
  ZarimanSyndicate: `${L}Syndicates/ZarimanName`,
  VoxSyndicate: `${L}Syndicates/VoxSolName`,
};

const read = (file) => JSON.parse(fs.readFileSync(path.join(pepDir, file), "utf8"));
const ranks = JSON.parse(
  fs.readFileSync(path.join(repoRoot, "src", "data", "syndicateRanks.json"), "utf8"),
);
const exportSyndicates = read("ExportSyndicates.json");

const out = {};
for (const locale of LOCALES) {
  const dict = read(`dict.${locale}.json`);
  const names = {};
  const titles = {};
  for (const meta of ranks.syndicates) {
    const entry = exportSyndicates[meta.tag];
    const nameKey = NAME_OVERRIDES[meta.tag] ?? entry?.name;
    if (typeof dict[nameKey] === "string") names[meta.tag] = dict[nameKey];
    for (const title of entry?.titles ?? []) {
      if (typeof dict[title.name] === "string")
        titles[`${meta.tag}.${title.level}`] = dict[title.name];
    }
  }
  out[locale] = { names, titles };
}

fs.writeFileSync(
  path.join(repoRoot, "src", "data", "syndicateNames.json"),
  `${JSON.stringify(out, null, 2)}\n`,
);
console.log(
  LOCALES.map(
    (l) =>
      `${l}: ${Object.keys(out[l].names).length} names, ${Object.keys(out[l].titles).length} titles`,
  ).join("\n"),
);
