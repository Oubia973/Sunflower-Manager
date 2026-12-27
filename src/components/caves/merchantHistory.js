function storageKey(farmId) {
  const id = String(farmId ?? "");
  return /^\d+$/.test(id) && Number(id) > 0 ? `sfm.caves.merchant.last-visit.v1.${id}` : null;
}

function hasOffers(visit) {
  return Number.isFinite(visit?.opensAt) && Number.isFinite(visit?.closesAt)
    && visit.closesAt > visit.opensAt && Array.isArray(visit.offers) && visit.offers.length > 0;
}

function readVisit(key) {
  if (!key) return null;
  try {
    const visit = JSON.parse(window.localStorage.getItem(key));
    return hasOffers(visit) ? visit : null;
  } catch {
    return null;
  }
}

export function rememberMerchantVisit(farmId, visit, now) {
  const key = storageKey(farmId);
  if (!key || !hasOffers(visit) || visit.opensAt > now) return;
  const previous = readVisit(key);
  if (previous && previous.opensAt >= visit.opensAt) return;

  const offers = visit.offers.map(({ slot, cost, reward, differenceFlower }) => {
    const { name, img, quantity, flower } = cost;
    return { slot, cost: { name, img, quantity, flower }, reward, differenceFlower };
  });
  try {
    window.localStorage.setItem(key, JSON.stringify({ opensAt: visit.opensAt, closesAt: visit.closesAt, offers }));
  } catch {
    // The current visit is still usable when storage is disabled.
  }
}

export function lastKnownMerchantVisit(farmId, visit, now) {
  const saved = readVisit(storageKey(farmId));
  const known = hasOffers(visit) && visit.opensAt <= now ? visit : null;
  if (saved && saved.opensAt <= now && (!known || saved.opensAt > known.opensAt)) return saved;
  return known;
}
