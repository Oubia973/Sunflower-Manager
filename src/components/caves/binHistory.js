function storageKey(farmId) {
  const id = String(farmId ?? "");
  return /^\d+$/.test(id) && Number(id) > 0 ? `sfm.caves.bin-history.v1.${id}` : null;
}

export function readBinHistory(farmId) {
  const key = storageKey(farmId);
  if (!key) return {};
  try {
    const history = JSON.parse(window.localStorage.getItem(key));
    return history && typeof history === "object" ? history : {};
  } catch {
    return {};
  }
}

export function rememberBinTools(farmId, machines) {
  const key = storageKey(farmId);
  if (!key || !machines?.some(machine => machine.digTools)) return;
  const history = readBinHistory(farmId);
  let changed = false;
  for (const { id, startedAt, digTools } of machines) {
    if (!/^[1-8]$/.test(id) || !(startedAt > 0) || !(digTools?.tiles > 0)) continue;
    const previous = Array.isArray(history[id]) ? history[id] : [];
    const seen = previous.find(row => row.startedAt === startedAt);
    if (seen && seen.tiles >= digTools.tiles) continue;
    history[id] = [...previous.filter(row => row.startedAt !== startedAt), { ...digTools, startedAt }]
      .sort((a, b) => b.startedAt - a.startedAt).slice(0, 3);
    changed = true;
  }
  if (!changed) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(history));
  } catch {
    // Forecasts remain available with browser storage disabled.
  }
}
