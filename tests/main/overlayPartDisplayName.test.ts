import { describe, expect, it, vi } from "vitest";

import { RELIC_REWARD_ITEMS } from "../../config/shared/ipcChannels";
import { createOverlayScanController } from "../../ipc/overlay/scan";

const PARENT = "/Lotus/Powersuits/Test/TestPrime";
const RECIPES = "/Lotus/Types/Recipes/WarframeRecipes";
const CHASSIS = `${RECIPES}/TestPrimeChassisComponent`;
const SYSTEMS = `${RECIPES}/TestPrimeSystemsComponent`;
const HELMET = `${RECIPES}/TestPrimeHelmetComponent`;

const ITEM_DB: Record<string, Record<string, unknown>> = {
  [CHASSIS]: { uniqueName: CHASSIS, name: "Test Prime Chassis", componentOf: PARENT },
  [PARENT]: {
    uniqueName: PARENT,
    name: "Test Prime",
    category: "Warframe",
    components: [
      { name: "Chassis", uniqueName: CHASSIS, itemCount: 1 },
      { name: "Systems", uniqueName: SYSTEMS, itemCount: 1 },
      { name: "Neuroptics", uniqueName: HELMET, itemCount: 1 },
    ],
  },
};

vi.mock("../../services/itemDatabase", () => ({
  localizedNameFields: (uniqueName: string | null | undefined, english: string) =>
    uniqueName === SYSTEMS ? { displayName: `Sistemas (${english})` } : {},
  lookupItem: (uniqueName: string) => ITEM_DB[uniqueName] || null,
  lookupItemByNameOrSlug: (name: string) =>
    Object.values(ITEM_DB).find((entry) => entry.name === name) || null,
  isReusableBlueprint: () => false,
  getAllItems: () => ITEM_DB,
}));

const noop = () => {};

describe("overlay set part displayName", () => {
  it("localizes translated parts and leaves the English identity", async () => {
    const events: Array<{ channel: string; payload: unknown }> = [];
    const controller = createOverlayScanController({
      log: { info: noop, warn: noop, error: noop },
      rewardScanner: {
        scanRewardsDetailed: async () => ({ items: [{ name: "Test Prime Chassis" }], meta: null }),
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
    const items = events.find((event) => event.channel === RELIC_REWARD_ITEMS)?.payload as Array<{
      setParts: Array<{ name: string; displayName?: string }>;
    }>;
    const parts = items[0].setParts;
    expect(parts.map((part) => part.name)).toEqual(["Chassis", "Systems", "Neuroptics"]);
    expect(parts[1].displayName).toBe("Sistemas (Systems)");
    expect(parts[0].displayName).toBeUndefined();
  });
});
