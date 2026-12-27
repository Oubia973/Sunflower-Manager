import { withTrysetTables } from "./trysetTables.js";

test("a reduced TryNFT table cannot mask the zero production cost returned for Inv", () => {
  const farm = {
    itables: { it: { Carrot: { pcosttry: 0, costtry: 0, harvesttry: 12 } } },
    tryNftData: { itables: { it: { Carrot: { costtry: 9, harvesttry: 10, img: "/carrot.png" } } } },
  };
  const merged = withTrysetTables(farm);
  expect(merged.itables.it.Carrot).toEqual({ pcosttry: 0, costtry: 0, harvesttry: 12, img: "/carrot.png" });
  expect(farm.tryNftData.itables.it.Carrot.costtry).toBe(9);
});

test("a projection-only response remains usable when the canonical table was omitted", () => {
  const result = withTrysetTables({ tryNftData: { itables: { it: { Carrot: { costtry: 0 } } } } });
  expect(result.itables.it.Carrot.costtry).toBe(0);
});

test("an outdated projection does not supplement a current Tryset", () => {
  const farm = { tryitRevision: 2, itables: { it: { Carrot: { pcosttry: 0 } } }, tryNftData: { _source: { tryitRevision: 1 }, itables: { it: { Carrot: { costtry: 9 } } } } };
  expect(withTrysetTables(farm)).toBe(farm);
});

test.each([
  ["boostables", "nft"], ["boostables", "nftw"], ["boostables", "buildng"],
  ["boostables", "bud"], ["boostables", "skilllgc"], ["boostables", "shrine"],
  ["itables", "compost"],
])("%s.%s keeps surviving rows in their previous order on replacement", (root, table) => {
  const previous = { [root]: { [table]: { A: {}, B: {}, Removed: {} } } };
  const response = {
    _replaceTables: [`${root}.${table}`],
    [root]: { [table]: { New: {}, B: {}, A: { tryit: 0 } } },
    tryNftData: { [root]: { [table]: { B: {}, A: { tryit: 1, img: "/a.png" } } } },
  };
  const result = withTrysetTables(response, previous);
  expect(Object.keys(result[root][table])).toEqual(["A", "B", "New"]);
  expect(result[root][table].A).toEqual({ tryit: 0, img: "/a.png" });
});
