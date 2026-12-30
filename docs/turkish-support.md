# Turkish support — working notes

Fork: `bahattinercan/WFHelper` (public fork of `WFHelper/WFHelper`, MIT).
Branch: `feat/turkish-support`, based on upstream `main` at `06fa6897`.

## Why

Warframe's Turkish client broke AlecaFrame: its own language table lists Turkish
under "Other" (relic reward overlay unsupported, riven overlays English-only, trade
history not recorded). AlecaFrame is closed source inside Overwolf and updates
itself, so patching it was rejected. WFHelper is the open-source (MIT) alternative:
inventory comes from the running game, item names already followed the game
language, only the on-screen scans were English-only.

Decisions taken with the owner:

- Fork WFHelper, add Turkish OCR and matching there; keep the fork public and send
  the work upstream as a PR.
- Keep the app UI in English; item names follow the game (Turkish).
- Build on the open upstream PRs #96 (OCR language follows game locale + localized
  matching + riven stat labels) and #67 (localized reward names).

## Commits on the branch

| Commit | What |
| --- | --- |
| `306f0322`, `1a4280f4` | Cherry-pick of upstream PR #96: Windows OCR language tag follows the game locale, localized reward aliases, localized display names (reward overlay, relic planner, set parts), riven stat label scaffold, tests. |
| `5fb7e719` | Cherry-pick of upstream PR #67: accent folding in `normalizeRewardWord` + localized reward test (the `2X` count handling from that PR lives in `expandLocalizedAliases`). |
| `0c3166e8` | Turkish layer: `foldDiacritics` folds İ/I/ı to i; `expandLocalizedAliases` carries the count DE drops ("2X Forma Blueprint" → alias "2X Forma Kalıp"); Turkish riven stat labels (`services/rivenStatLabels.ts`); `config/shared/turkishRivenText.ts` rewrites Turkish riven OCR text to the English stat vocabulary; `parseRivenStats` uses it when the game locale is `tr`; tests. |
| `9428b0ed` | Docs: README and getting-started now say scans follow **Settings > Item names** instead of "set the game to English". |
| `f6d49982` | `warframe-api-helper` download URL `Sainan/` → `hex-call/` (the repo moved; GitHub API answered 301 and the helper download failed). About card and README links updated. |
| `eaf7b2ce` | Turkish riven OCR slips seen in the live log: token-based phrase table with one exact pass and one single-letter-slip pass ("Statu Sansl" → Status Chance), tolerant faction regex ("Glneer'a" → Damage to Grineer), glued value ("+95,4%Kritik"). |

Key files:

- `config/shared/textNormalize.ts` — `foldDiacritics` (Turkish i).
- `config/shared/turkishRivenText.ts` — Turkish → English riven text.
- `services/rewardScannerMatch.ts` — localized aliases, count prefix, canonical item.
- `services/relicService.ts`, `services/itemDatabase.ts` — localized names from
  `src/data/itemNames/tr.json` (3,899 DE strings; 577 of 608 relic reward items get a
  Turkish `displayName`, the rest are proper names / untranslated).
- `services/rivenStatLabels.ts` — Turkish riven labels for the app UI.
- `ipc/overlay/rivenScanText.ts` — calls the Turkish rewrite for locale `tr`.
- `services/apiHelperRunner.ts` — helper release URL.
- `services/ocrLanguage.ts` — `tr` → Windows OCR tag `tr` (already in PR #96).

## Live verification on game3090

Test machine: game3090 (Windows 11, Warframe installed, Warframe UI in Turkish,
WFHelper installed at `%LOCALAPPDATA%\Programs\WFHelper\WFHelper.exe`).
Settings used: **Item names = Türkçe**, Display language English, inventory source
first "Import AlecaFrame cache" (`%LOCALAPPDATA%\AlecaFrame\lastData.dat`).

Evidence from `%APPDATA%\WFHelper\logs\main.log`:

- Relic selection overlay: era OCR preview `"MESO ÇAĞI"` → `era=meso`, 81 refinement
  rows sent.
- Relic reward overlay (2.2.0-tr.1): 4/4 slots exact, avg 1.000, 513 ms — read
  `Forma Kalıp`, `Athodai Prime Kalıp`, `Forma Kalıp`, `Cedo Prime Namlu`.
- Riven scan, Tenet Glaxion (Turkish card, ONNX reader drops diacritics):
  `%+112,9 Coklu Atis` → +112.9% Multishot, `%+111,4 Statu Sansi` → +111.4% Status
  Chance, `+2,4 Delip Gecme` → +2.4% Punch Through, `Corpus'a x1,42 Hasar verir` →
  Damage to Corpus multiplier.
- Failure found on 2.2.0-tr.1 (Braton riven, new roll): `%+111,2 Statu Sansl` was
  unparsed (dotless ı read as l) → card counted as 3/4 stats → "incomplete card
  read" → overlay showed "Couldn't read the new roll". Fixed in `eaf7b2ce`, shipped
  in 2.2.0-tr.2; unit-tested with the exact log lines, live re-test open.
- Inventory helper: download failed with `GitHub API returned 301` (moved repo) and
  the native fallback scan reported `the auth token just was not found in game
  memory`. URL fixed in `f6d49982`; the pinned helper 1.1.1 exe
  (sha256 `3f883abb…b8f6`) was placed at
  `%APPDATA%\WFHelper\api-helper\warframe-api-helper.exe`. Running that exe from an
  ssh session hung, so it has to be verified from the app's own session.

## Build and test (laptop `C:\Orca\WFHelper`)

- Node 22.23.4, pnpm 11.1.2 via corepack. Run pnpm through Git Bash
  (`C:\Program Files\Git\bin\bash.exe -lc 'cd /c/Orca/WFHelper && …'`) because
  PowerShell blocks `pnpm.ps1`.
- Gates: `pnpm test` (417 files, ~5905 tests), `pnpm run typecheck`,
  `pnpm run lint`, `pnpm run format:check`, `pnpm run check`, `pnpm run build`.
- Installer: do **not** run `pnpm version` + `pnpm dist:win`; changing the version
  makes pnpm auto-run `pnpm install`, which stalled on registry optional packages.
  Edit `package.json` version with PowerShell to `2.2.0-tr.N`, run `pnpm run build`
  and `node node_modules/electron-builder/cli.js --win nsis`, then
  `git checkout -- package.json`. Output: `release/WFHelper-<version>-Setup.exe`.
- `2.2.0-tr.N` sorts above upstream `2.1.1`, so the packaged app does not offer the
  upstream update. `build.publish` still points at `WFHelper/WFHelper`; change it to
  `bahattinercan/WFHelper` if the fork ever ships its own releases.
- Install on game3090: stop `WFHelper`, `scp` the installer to `Downloads`, run
  `Start-Process -ArgumentList /S -Wait`, check
  `(Get-Item …\WFHelper.exe).VersionInfo.FileVersion`.

## Open items

- Re-test the same Braton new-roll screen on 2.2.0-tr.2 (the `Statu Sansl` fix).
- Verify helper inventory after tr.2 (helper exe is in place; switch source to
  helper in the app).
- Live check trade history / Stats in the Turkish client.
- The riven overlay chips still print English stat names (parsed canonical names);
  PR #96 localizes the finder/detail UI only.
- Push `feat/turkish-support` to `bahattinercan/WFHelper` and open the upstream PR
  (mention PR #96, #67, and that #98 never merged while the helper URL broke).
- Optional, not requested: Turkish app UI locale (en/de/zh ship today).
