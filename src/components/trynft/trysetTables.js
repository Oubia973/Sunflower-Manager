import { selectCurrentProjection } from "../../utils/farmState.js";

// Page projections contain fewer fields than the canonical tables. Supplement
// missing rows/fields without replacing the full table or losing numeric zero.
function supplementTables(canonical = {}, projected = {}, keepCatalogOrder = () => true) {
  const tables = { ...projected, ...canonical };
  Object.entries(projected).forEach(([tableName, rows]) => {
    const rootRows = canonical[tableName];
    if (!rootRows || !rows) return;
    tables[tableName] = keepCatalogOrder(tableName)
      ? { ...rootRows, ...rows }
      : { ...rows, ...rootRows };
    Object.entries(rows).forEach(([name, row]) => {
      if (!Object.hasOwn(rootRows, name)) return;
      const rootRow = rootRows[name];
      tables[tableName][name] = rootRow ? { ...row, ...rootRow } : rootRow;
    });
  });
  return tables;
}

function keepExistingRowsFirst(previous, next) {
  const existingRows = Object.keys(previous || {})
    .filter((name) => Object.hasOwn(next, name))
    .map((name) => [name, next[name]]);
  return { ...Object.fromEntries(existingRows), ...next };
}

export function withTrysetTables(farmState = {}, previousState) {
  const extra = selectCurrentProjection(farmState, "tryNftData");
  const supplemented = extra ? {
    ...farmState,
    skillUpgrade: extra.skillUpgrade || farmState.skillUpgrade || {},
    trySummary: extra.trySummary || farmState.trySummary || {},
    itables: supplementTables(farmState.itables, extra.itables, (name) => name === "compost"),
    boostables: supplementTables(farmState.boostables, extra.boostables),
  } : farmState;
  const replacedPaths = farmState._replaceTables;
  if (!previousState || !Array.isArray(replacedPaths) || replacedPaths.length === 0) return supplemented;

  const replacement = { ...supplemented };
  replacedPaths.forEach((path) => {
    const [root, table] = path.split(".");
    if (root !== "boostables" && path !== "itables.compost") return;
    const nextRows = supplemented[root]?.[table];
    if (!nextRows) return;
    if (replacement[root] === supplemented[root]) replacement[root] = { ...supplemented[root] };
    replacement[root][table] = keepExistingRowsFirst(previousState[root]?.[table], nextRows);
  });
  return replacement;
}
