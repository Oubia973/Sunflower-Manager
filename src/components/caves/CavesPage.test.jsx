import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import CavesPage from "./CavesPage";
import { useAppCtx } from "../../context/AppCtx";
import { ColorValue } from "../../fct";

jest.mock("../../context/AppCtx", () => ({ useAppCtx: jest.fn() }));

const plan = quantity => ({ inputs: { rows: [{ name: "Wood", quantity, owned: 4, missing: quantity - 4 }], productionCoins: quantity * 2, marketFlower: null },
  durationMs: 43200000, firstBatch: false, composition: { Mushroom: 6, Beetle: 2, Mud: 17 },
  expectedOutput: { Mud: 17, "Wild Mushroom": 5.4 }, beetleFeedXp: 448,
  tools: { expectedShovelsForFullPatch: 25, fullPatchShovelCoins: 650, expectedDrillCoins: null } });
function context(tried = false) {
  return { data: { dataSetFarm: { cavesData: {
    state: "placed", tier: 1, stocks: [{ name: "Mud", quantity: 0 }],
    machines: [{ id: "1", state: "batch", recipe: "Mushroom", readyAt: 1, remainingTiles: 24, remainingByType: null }],
    recipes: [{ name: "Mushroom", crop: null, active: plan(10), try: plan(8.5) },
      { name: "Mud", crop: "Carrot", active: plan(20), try: plan(17) },
      { name: "Mud", crop: "Sunflower", active: plan(500), try: plan(425) }],
  } } }, ui: { TryChecked: tried } };
}
test("Caves distinguishes stock, current batch facts, unknown prices and next-batch estimates", () => {
  useAppCtx.mockReturnValue(context());
  const markup = renderToStaticMarkup(<CavesPage />);
  expect(markup).toContain("24 / 25 tiles left");
  expect(markup).toContain("Remaining tile types unknown");
  expect(markup).toContain("Missing 6");
  expect(markup).toContain("Unknown");
  expect(markup).toContain("not guaranteed rewards");
});
test("Caves switches comparisons and lets the user choose a Mud ingredient", async () => {
  const oldActFlag = global.IS_REACT_ACT_ENVIRONMENT;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div"), root = createRoot(host);
  try {
    useAppCtx.mockReturnValue(context());
    await act(async () => root.render(<CavesPage />));
    expect(host.querySelector(".caves-inputs strong").textContent).toBe("10");
    useAppCtx.mockReturnValue(context(true));
    await act(async () => root.render(<CavesPage />));
    expect(host.querySelector(".caves-inputs strong").textContent).toBe("8.5");
    await act(async () => host.querySelector('[aria-label="Cave mix"]').click());
    const mudOption = [...document.querySelectorAll('.caves-options [role="option"]')].find(option => option.querySelector('.cd-labelMain')?.textContent === 'Mud');
    expect(mudOption.querySelector('.caves-option-prices').textContent).toContain('17');
    expect(mudOption.querySelector('[title="Production cost per batch (Coins)"]').textContent).toContain('34');
    expect(mudOption.querySelector('img')).not.toBeNull();
    await act(async () => mudOption.click());
    expect(host.querySelector(".caves-inputs strong").textContent).toBe("17");
    await act(async () => host.querySelector('[aria-label="Mud ingredient"]').click());
    const sunflower = [...document.querySelectorAll('.caves-options [role="option"]')].find(option => option.querySelector('.cd-labelMain')?.textContent === 'Sunflower');
    expect(sunflower.querySelector('[title="Market cost per batch (Flower)"]').textContent).toContain('Unknown');
    await act(async () => sunflower.click());
    expect(host.querySelector(".caves-inputs strong").textContent).toBe("425");
    expect(host.textContent).toContain("24 / 25 tiles left");
  } finally {
    await act(async () => root.unmount());
    global.IS_REACT_ACT_ENVIRONMENT = oldActFlag;
  }
});
test("Caves gives a refresh message when its projection is missing or stale", () => {
  const ctx = context(); ctx.data.dataSetFarm.cavesData._source = { stale: true };
  useAppCtx.mockReturnValue(ctx);
  expect(renderToStaticMarkup(<CavesPage />)).toContain("Refresh the farm");
});

test("Caves shows expired merchant offers as history without current availability", () => {
  const ctx = context();
  ctx.ui.cavesView = "merchant";
  const now = Date.now();
  const cost = { name: "Wood", quantity: 5, owned: 4, missing: 1, flower: 0.5 };
  const reward = { name: "Stone", quantity: 2, flower: 0.6 };
  const visit = { opensAt: now - 60_000, closesAt: now + 60_000, nextOpensAt: now + 120_000, offers: [
    { slot: 1, cost, reward, remaining: 1, unlocked: true, differenceFlower: 0.1 },
    { slot: 2, cost, reward, remaining: 0, unlocked: true, differenceFlower: -0.1 },
    { slot: 3, cost, reward, remaining: 1, unlocked: false, differenceFlower: null },
    { slot: 4, cost, reward, remaining: 1, unlocked: false, differenceFlower: 0 },
  ] };
  ctx.data.dataSetFarm.cavesData.merchant = visit;
  useAppCtx.mockReturnValue(ctx);
  const markup = renderToStaticMarkup(<CavesPage />);
  expect(markup).toContain(`style="color:${ColorValue(0.1, 0, 10)}">+0.1`);
  expect(markup).toContain(`style="color:${ColorValue(-0.1, 0, 10)}">-0.1`);
  expect(markup).toContain(`style="color:${ColorValue(0, 0, 10)}">0`);
  expect(markup).not.toMatch(/Profitable|Unprofitable|Break-even/);
  expect(markup).toContain("Missing 1");
  expect(markup).toContain("Sold out");
  expect(markup).toContain("Requires Cave tier 3");
  expect(markup).toContain('title="Market price unavailable">—');
  expect(markup).not.toContain("Current batches");
  visit.closesAt = now - 1;
  const expired = renderToStaticMarkup(<CavesPage />);
  expect(expired).toContain("Away");
  expect(expired).toContain("Last known offers");
  expect(expired).toContain("Recorded market difference");
  expect(expired).toContain(`style="color:${ColorValue(0.1, 0, 10)}">+0.1`);
  expect(expired).not.toContain("Sold out");
  expect(expired).not.toContain("Missing 1");
});

test("Caves remembers the last nonempty merchant visit for the observed farm only", async () => {
  const oldActFlag = global.IS_REACT_ACT_ENVIRONMENT;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div"), root = createRoot(host);
  const key = "sfm.caves.merchant.last-visit.v1.901";
  localStorage.removeItem(key);
  const ctx = context();
  ctx.data.dataSetFarm.frmid = 901;
  const now = Date.now();
  const cave = ctx.data.dataSetFarm.cavesData;
  cave.merchant = { opensAt: now - 60_000, closesAt: now - 5_000, nextOpensAt: now + 60_000, offers: [{
    slot: 1, cost: { name: "Wood", quantity: 5, owned: 4, missing: 1, flower: 0.5 },
    reward: { name: "Stone", quantity: 2, flower: 0.6 }, differenceFlower: 0.1,
  }] };
  try {
    useAppCtx.mockReturnValue(ctx);
    await act(async () => root.render(<CavesPage />));
    cave.merchant = { ...cave.merchant, offers: [] };
    ctx.ui.cavesView = "merchant";
    await act(async () => root.render(<CavesPage />));
    expect(host.textContent).toContain("Last known offers");
    expect(host.textContent).toContain("Away");
    expect(host.textContent).toContain("Wood");
    expect(host.textContent).not.toContain("Availability");

    ctx.data.dataSetFarm.frmid = 902;
    await act(async () => root.render(<CavesPage />));
    expect(host.textContent).toContain("No previous offers recorded");
    expect(host.textContent).not.toContain("Wood");
  } finally {
    await act(async () => root.unmount());
    localStorage.removeItem(key);
    global.IS_REACT_ACT_ENVIRONMENT = oldActFlag;
  }
});

test("Caves uses the published visit window for the merchant progress and countdown", () => {
  const ctx = context();
  ctx.ui.cavesView = "merchant";
  ctx.data.dataSetFarm.cavesData.merchant = {
    opensAt: 60_000, closesAt: 180_000, nextOpensAt: 540_000, offers: [],
  };
  useAppCtx.mockReturnValue(ctx);
  const clock = jest.spyOn(Date, "now");
  try {
    clock.mockReturnValue(120_000);
    const open = renderToStaticMarkup(<CavesPage />);
    expect(open).toContain('aria-label="Current visit progress"');
    expect(open).toContain('value="60000" max="120000"');
    expect(open).toContain("Visit length");

    clock.mockReturnValue(360_000);
    const away = renderToStaticMarkup(<CavesPage />);
    expect(away).toContain('aria-label="Time until next visit"');
    expect(away).toContain('value="180000" max="360000"');
    expect(away).toContain("Last visit lasted");

    clock.mockReturnValue(540_000);
    const due = renderToStaticMarkup(<CavesPage />);
    expect(due).not.toContain("<progress");
    expect(due).toContain("Refresh the farm for the current visit.");
  } finally {
    clock.mockRestore();
  }
});

test("Caves puts ready bins ahead of growing and idle bins", () => {
  const ctx = context();
  ctx.data.dataSetFarm.cavesData.machines.unshift(
    { id: "idle-test", state: "idle" },
    { id: "growing-test", state: "batch", readyAt: Date.now() + 60_000, remainingTiles: 25 },
  );
  useAppCtx.mockReturnValue(ctx);
  const markup = renderToStaticMarkup(<CavesPage />);
  expect(markup.indexOf("Ready to dig")).toBeLessThan(markup.indexOf("growing-test"));
  expect(markup.indexOf("growing-test")).toBeLessThan(markup.indexOf("idle-test"));
});

test("a growing bin shows its forecast and a prior observation for that same bin", async () => {
  const oldActFlag = global.IS_REACT_ACT_ENVIRONMENT;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div"), root = createRoot(host);
  const key = "sfm.caves.bin-history.v1.901";
  localStorage.removeItem(key);
  const ctx = context(true);
  ctx.data.dataSetFarm.frmid = 901;
  const cave = ctx.data.dataSetFarm.cavesData;
  const now = Date.now();
  cave.machines[0] = { ...cave.machines[0], startedAt: now - 60_000,
    digTools: { tiles: 20, probableDrills: 4, unknownTiles: 4 } };
  try {
    useAppCtx.mockReturnValue(ctx);
    await act(async () => root.render(<CavesPage />));
    cave.machines = [{ id: "1", state: "batch", recipe: "Mud", startedAt: now, readyAt: now + 60_000,
      remainingTiles: 25, forecast: { expectedOutput: { Mud: 38 }, grossFlower: 1.2,
        routes: [{ shovels: 25, drills: 0, coins: 650 }, { shovels: 9, drills: 4, coins: 320 }] } }];
    await act(async () => root.render(<CavesPage />));
    const forecast = host.querySelector(".caves-bin-forecast");
    expect(forecast.getAttribute("aria-label")).toBe("Full patch estimate · Active");
    expect(forecast.querySelector('[title="Mixed route"]').textContent).toContain("320");
    expect(forecast.querySelector('[title="Gross market value"]').textContent).toContain("1.2");
    expect(forecast.textContent).toMatch(/Last batch.*4\s+likely.*20\/25 observed/);
    ctx.data.dataSetFarm.frmid = 902;
    await act(async () => root.render(<CavesPage />));
    expect(host.querySelector(".caves-bin-forecast").textContent).toContain("No history on this browser");
  } finally {
    await act(async () => root.unmount());
    localStorage.removeItem(key);
    global.IS_REACT_ACT_ENVIRONMENT = oldActFlag;
  }
});
