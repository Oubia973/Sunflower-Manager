import { getOrderedWearableEntries } from "./wearableDisplayOrder";

test("wearable order survives an Apply response with reordered keys and changed selections", () => {
  const rows = {
    "Duende Shoes": { displayOrder: 0, tryit: 0 },
    "Duende Pants": { displayOrder: 1 },
    "Duende Shirt": { displayOrder: 2 },
    "Golden Spatula": { displayOrder: 3, tryit: 0 },
    Cattlegrim: { displayOrder: 4 },
    "Duende Hat": { displayOrder: 5 },
    "Fish Trap": { displayOrder: 6 },
    "Faction Armor": { displayOrder: 7 },
    "Faction Medallion": { displayOrder: 8 },
  };
  const before = getOrderedWearableEntries(rows).map(([name]) => name);
  const response = Object.fromEntries(Object.entries(rows).reverse().map(([name, row]) => [name, { ...row, tryit: 1 }]));
  const originalKeys = Object.keys(response);
  const after = getOrderedWearableEntries(response);
  expect(after.map(([name]) => name)).toEqual(before);
  expect(after.find(([name]) => name === "Golden Spatula")[1].tryit).toBe(1);
  expect(Object.keys(response)).toEqual(originalKeys);
});

test("legacy payloads retain ticket/chapter/faction grouping and the ordinary wearable order", () => {
  const rows = { "Faction Medallion": {}, Harpoon: {}, Cattlegrim: {}, "Duende Shirt": {}, "Golden Spatula": {}, "Faction Armor": {}, "Duende Hat": {}, "Duende Shoes": {}, "Duende Pants": {} };
  expect(getOrderedWearableEntries(rows).map(([name]) => name)).toEqual([
    "Duende Shoes", "Duende Pants", "Duende Shirt", "Cattlegrim", "Golden Spatula", "Duende Hat", "Harpoon", "Faction Armor", "Faction Medallion",
  ]);
});
