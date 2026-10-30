import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import CavesPage from "./CavesPage";
import { useAppCtx } from "../../context/AppCtx";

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
