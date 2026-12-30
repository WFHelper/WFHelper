# AGENTS.md — WFHelper fork (bahattinercan)

Public fork of `WFHelper/WFHelper` (MIT). The active work is on branch
`feat/turkish-support`; read `docs/turkish-support.md` first for the Turkish
support change set, live evidence from game3090, build steps and open items.

## Ground rules

- Upstream conventions win: commit subjects use the repo hook format
  `[tag] - lowercase phrase` (max 72 chars, no body), see
  `scripts/check-commit-msg.mjs`.
- Gates before claiming done: `pnpm test`, `pnpm run typecheck`, `pnpm run lint`,
  `pnpm run format:check`, `pnpm run check`. On this machine run pnpm from Git
  Bash (`C:\Program Files\Git\bin\bash.exe -lc 'cd /c/Orca/WFHelper && …'`).
- Do not run `pnpm version` / `pnpm dist:win` after editing the version: pnpm
  auto-installs and stalls. Bump the version in `package.json` by hand, run
  `pnpm run build`, then `node node_modules/electron-builder/cli.js --win nsis`,
  then restore `package.json` (details in `docs/turkish-support.md`).
- Keep English as the join key everywhere. Localized names are display aliases
  (`displayName`) or scan aliases (`canonicalName`); pricing, inventory and
  warframe.market matching must keep using the English names.
- Never touch the upstream publish channel for test builds; keep `build.publish`
  as upstream unless the fork starts shipping releases.
- Push only when the owner asks; branch stays local until then.

## Test environment

- Build machine: laptop (`C:\Orca\WFHelper`).
- Game/test machine: game3090 — Warframe in Turkish, WFHelper installed at
  `%LOCALAPPDATA%\Programs\WFHelper\WFHelper.exe`. Logs:
  `%APPDATA%\WFHelper\logs\main.log`; scan debug: `%APPDATA%\WFHelper\scan-debug`
  and `%APPDATA%\WFHelper\riven-scan-debug`.
- Settings on game3090: **Item names = Türkçe**, Display language English.
- Installer upgrade: stop WFHelper, copy `release\WFHelper-<version>-Setup.exe`
  to game3090 `Downloads`, run it with `/S` and wait, then check
  `(Get-Item …\WFHelper.exe).VersionInfo.FileVersion`.
