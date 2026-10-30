const TICKETS = ["Duende Shoes", "Duende Pants", "Duende Shirt"];
const CHAPTER = ["Duende Hat", "Hercules Beetle Hat", "Pig Onesie", "Firefly Aura", "Antique Dress", "Harpoon", "Ascension Staff", "Fish Trap"];
const FACTION = ["Faction Armor", "Faction Sword", "Faction Helmet", "Faction Pants", "Faction Sabatons", "Faction Crown", "Faction Shield", "Faction Quiver", "Faction Medallion"];

// Merged responses can change object insertion order. Display order comes from
// the catalog, with explicit groups also supporting older cached responses.
export function getOrderedWearableEntries(wearables = {}) {
  const rank = (name, row) => {
    for (const [group, names] of [[0, TICKETS], [2, CHAPTER], [3, FACTION]]) {
      const position = names.indexOf(name);
      if (position >= 0) return [group, position];
    }
    return [1, Number.isSafeInteger(row?.displayOrder) && row.displayOrder >= 0 ? row.displayOrder : Number.MAX_SAFE_INTEGER];
  };
  return Object.entries(wearables).map(([name, row]) => ({ name, row, rank: rank(name, row) }))
    .sort((a, b) => a.rank[0] - b.rank[0] || a.rank[1] - b.rank[1])
    .map(({ name, row }) => [name, row]);
}
