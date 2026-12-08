/**
 * The private operations-team ticket on the Hebrew Six Yogas page.
 *
 * It is handed out by link to the visit's operations team only, so two things
 * must hold: the tier is hidden (never on the pricing cards or in the modal's
 * select), and it is a fixed 3,000 NIS - not an open amount like the test ticket.
 */
import { describe, it, expect, vi } from "vitest";
import { registrationConfig } from "@/pages/SixYogasNigumaRetreat";

// The page module pulls in lib/supabase, which throws at import time when the
// Supabase env vars are absent (they are absent in CI), so stub it.
vi.mock("@/lib/supabase", () => ({
  supabase: { from: () => ({ insert: async () => ({ error: null }) }) },
}));

const TEAM_TIER_ID = "EGN_2026_Team";

describe("Hebrew hidden operations-team tier", () => {
  const tier = registrationConfig.tiers.find((t) => t.id === TEAM_TIER_ID);

  it("exists, is hidden, and is a fixed 3,000 NIS", () => {
    expect(tier).toBeTruthy();
    expect(tier!.hidden).toBe(true);
    expect(tier!.priceValue).toBe(3000);
    expect(tier!.priceDisplay).toBe("3,000");
    expect(tier!.currencySymbol).toBe("₪");
    expect(tier!.openAmount).toBeFalsy();
  });

  it("is not one of the tiers the public page offers", () => {
    const publicIds = registrationConfig.tiers.filter((t) => !t.hidden).map((t) => t.id);
    expect(publicIds).toEqual(["EGN_2026_Quad"]);
  });
});

describe("Hebrew hidden split-payment tier", () => {
  const tier = registrationConfig.tiers.find((t) => t.id === "EGN_2026_Quad_Split");

  it("exists, is hidden, and is the fixed 1,950 NIS card balance", () => {
    expect(tier).toBeTruthy();
    expect(tier!.hidden).toBe(true);
    expect(tier!.priceValue).toBe(1950);
    expect(tier!.priceDisplay).toBe("1,950");
    expect(tier!.openAmount).toBeFalsy();
  });
});

describe("Hebrew hidden 8-payment room-for-4 tier", () => {
  const tier = registrationConfig.tiers.find((t) => t.id === "EGN_2026_Quad_8");

  it("exists, is hidden, and is the fixed 3,950 NIS room-for-4 price", () => {
    expect(tier).toBeTruthy();
    expect(tier!.hidden).toBe(true);
    expect(tier!.priceValue).toBe(3950);
    expect(tier!.openAmount).toBeFalsy();
  });
});

describe("Hebrew hidden no-lodging tier", () => {
  const tier = registrationConfig.tiers.find((t) => t.id === "EGN_2026_NoLodging");

  it("exists, is hidden, and is the fixed 1,950 NIS no-lodging price", () => {
    expect(tier).toBeTruthy();
    expect(tier!.hidden).toBe(true);
    expect(tier!.priceValue).toBe(1950);
    expect(tier!.openAmount).toBeFalsy();
  });
});

describe("Hebrew hidden professional-training room-for-4 tier", () => {
  const tier = registrationConfig.tiers.find((t) => t.id === "EGN_2026_Quad_Training");

  it("exists, is hidden, and is the fixed 3,950 NIS room-for-4 price", () => {
    expect(tier).toBeTruthy();
    expect(tier!.hidden).toBe(true);
    expect(tier!.priceValue).toBe(3950);
    expect(tier!.openAmount).toBeFalsy();
  });
});

describe("Hebrew hidden day-visitor tier (Sun-Wed, no room, 6 meals)", () => {
  const tier = registrationConfig.tiers.find((t) => t.id === "EGN_2026_DayVisit_4");

  it("exists, is hidden, is the fixed 600 NIS price, and comes to Ein Gedi", () => {
    expect(tier).toBeTruthy();
    expect(tier!.hidden).toBe(true);
    expect(tier!.priceValue).toBe(600);
    expect(tier!.openAmount).toBeFalsy();
    expect(registrationConfig.residentialTierIds).toContain("EGN_2026_DayVisit_4");
  });
});

describe("Hebrew hidden partial-stay tier (room for 4, 3 days / 2 nights Mon-Wed)", () => {
  const tier = registrationConfig.tiers.find((t) => t.id === "EGN_2026_Partial_2N");

  it("exists, is hidden, is the fixed 1,875 NIS price, and comes to Ein Gedi", () => {
    expect(tier).toBeTruthy();
    expect(tier!.hidden).toBe(true);
    expect(tier!.priceValue).toBe(1875);
    expect(tier!.openAmount).toBeFalsy();
    expect(registrationConfig.residentialTierIds).toContain("EGN_2026_Partial_2N");
  });
});

describe("Hebrew hidden one-night tier (room for 4, Fri-Sat 11-12.12)", () => {
  const tier = registrationConfig.tiers.find((t) => t.id === "EGN_2026_Partial_1N");

  it("exists, is hidden, is the fixed 750 NIS price, and comes to Ein Gedi", () => {
    expect(tier).toBeTruthy();
    expect(tier!.hidden).toBe(true);
    expect(tier!.priceValue).toBe(750);
    expect(tier!.openAmount).toBeFalsy();
    expect(registrationConfig.residentialTierIds).toContain("EGN_2026_Partial_1N");
  });
});

describe("Hebrew hidden upgrade tier (no lodging -> room for 4, Tue-Sat 8-12.12)", () => {
  const tier = registrationConfig.tiers.find((t) => t.id === "EGN_2026_Upgrade_4N");

  it("exists, is hidden, is the fixed 1,350 NIS price, and comes to Ein Gedi", () => {
    expect(tier).toBeTruthy();
    expect(tier!.hidden).toBe(true);
    expect(tier!.priceValue).toBe(1350);
    expect(tier!.openAmount).toBeFalsy();
    expect(registrationConfig.residentialTierIds).toContain("EGN_2026_Upgrade_4N");
  });
});

describe("Hebrew hidden extension tier (one more night, Wed-Thu 9-10.12)", () => {
  const tier = registrationConfig.tiers.find((t) => t.id === "EGN_2026_Extend_1N");

  it("exists, is hidden, is the fixed 750 NIS price, and comes to Ein Gedi", () => {
    expect(tier).toBeTruthy();
    expect(tier!.hidden).toBe(true);
    expect(tier!.priceValue).toBe(750);
    expect(tier!.openAmount).toBeFalsy();
    expect(registrationConfig.residentialTierIds).toContain("EGN_2026_Extend_1N");
  });
});
