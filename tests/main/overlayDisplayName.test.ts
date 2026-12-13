import { describe, expect, it, vi } from "vitest";

import { RELIC_REWARD_ITEMS } from "../../config/shared/ipcChannels";
import { createOverlayScanController } from "../../ipc/overlay/scan";

const TRANSLATED = "/Lotus/Types/Recipes/WarframeRecipes/ZaktiPrimeReceiver";
const UNTRANSLATED = "/Lotus/Types/Recipes/WarframeRecipes/NoTranslation";

const ITEM_DB: Record<string, Record<string, unknown>> = {
  [TRANSLATED]: { uniqueName: TRANSLATED, name: "Zakti Prime Receiver" },
  [UNTRANSLATED]: { uniqueName: UNTRANSLATED, name: "Untranslated Thing" },
};

vi.mock("../../services/itemDatabase", () => ({
  localizedNameFields: (uniqueName: string | null | undefined) =>
    uniqueName === TRANSLATED ? { displayName: "Receptor de Zakti Prime" } : {},
  lookupItem: (uniqueName: string) => ITEM_DB[uniqueName] || null,
  lookupItemByNameOrSlug: (name: string) =>
    Object.values(ITEM_DB).find((entry) => entry.name === name) || null,
  isReusableBlueprint: () => false,
  getAllItems: () => ITEM_DB,
}));

const noop = () => {};

async function scan(name: string) {
  const events: Array<{ channel: string; payload: unknown }> = [];
  const controller = createOverlayScanController({
    log: { info: noop, warn: noop, error: noop },
    rewardScanner: {
      scanRewardsDetailed: async () => ({ items: [{ name }], meta: null }),
    },
    ctx: {
      overlaySettings: {},
      overlayWindow: null,
      currentInventoryData: { MiscItems: [], Recipes: [], PendingRecipes: [] },
    },
    windows: {
      setAnchorMeta: noop,
      getAnchorMeta: () => null,
      positionOverlayWindow: noop,
      sendOverlayEvent: (channel: string, payload?: unknown) => events.push({ channel, payload }),
      scheduleOverlayAutoHide: noop,
      clearOverlayAutoHideTimer: noop,
      createOverlayWindow: noop,
    },
  });
  await controller.dispatchRewardScan("manual");
  const items = events.find((event) => event.channel === RELIC_REWARD_ITEMS)?.payload;
  return (Array.isArray(items) ? items[0] : null) as Record<string, unknown> | null;
}

describe("overlay reward displayName", () => {
  it("adds the localized displayName and keeps the English identity", async () => {
    const item = await scan("Zakti Prime Receiver");
    expect(item?.displayName).toBe("Receptor de Zakti Prime");
    expect(item?.name).toBe("Zakti Prime Receiver");
    expect(item?.uniqueName).toBe(TRANSLATED);
  });

  it("omits displayName when there is no translation", async () => {
    const item = await scan("Untranslated Thing");
    expect(item?.displayName).toBeUndefined();
    expect(item?.name).toBe("Untranslated Thing");
  });
});
