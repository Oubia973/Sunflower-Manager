import React, { useEffect, useState } from "react";
import { useAppCtx } from "../../context/AppCtx";
import { selectCurrentProjection } from "../../utils/farmState";
import { imgcoins, imgsfl } from "../../constants/images";
import DList from "../../dlist";
import "./CavesPage.css";

const number = value => value === null || value === undefined || !Number.isFinite(Number(value)) ? "Unknown" : Number(value).toLocaleString("en-US", { maximumFractionDigits: 3 });
const duration = value => {
  if (value == null || !Number.isFinite(Number(value))) return "Unknown";
  const minutes = Math.max(0, Math.round(Number(value) / 60000));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h${minutes % 60 ? `${minutes % 60}min` : ""}` : `${minutes}min`;
};
const ITEM_ICONS = {
  Coins: imgcoins, Flower: imgsfl,
  Mushroom: "./icon/res/mushroom.png", "Wild Mushroom": "./icon/res/mushroom.png",
  "Magic Mushroom": "./icon/res/magic_mushroom.png", Beetle: "./icon/chapter16/green_beetle.webp",
  Mud: "./icon/chapter16/mud.webp", "Green Beetle": "./icon/chapter16/green_beetle.webp",
  "Blue Beetle": "./icon/chapter16/blue_beetle.webp", "Pink Beetle": "./icon/chapter16/pink_beetle.webp",
  "Amber Beetle": "./icon/chapter16/amber_beetle.webp", "Sand Shovel": "./icon/tools/sand_shovel.png",
  "Sand Drill": "./icon/tools/sand_drill.png",
};
function Item({ name, img }) {
  const source = img || ITEM_ICONS[name];
  return <span className="caves-item" title={name}>{source ? <img src={source} alt={name} /> : name}</span>;
}
function Inputs({ rows }) {
  return <ul className="caves-inputs">{rows.map(row => <li key={row.name}>
    <Item name={row.name} img={row.img} /><strong>{number(row.quantity)}</strong>
    <span className={row.missing > 0 ? "caves-short" : ""}>{row.owned == null ? "Stock unknown" : `Stock ${number(row.owned)}${row.missing > 0 ? ` · Missing ${number(row.missing)}` : ""}`}</span>
  </li>)}</ul>;
}
function RecipePrices({ plan, showIngredient = false }) {
  const ingredient = plan?.inputs?.rows?.[0];
  return <span className="caves-option-prices">
    <span title="Ingredient quantity per batch">{showIngredient && ingredient ? <Item name={ingredient.name} img={ingredient.img} /> : null}{number(ingredient?.quantity)}</span>
    <span title="Production cost per batch (Coins)">{number(plan?.inputs?.productionCoins)} <Item name="Coins" /></span>
    <span title="Market cost per batch (Flower)">{number(plan?.inputs?.marketFlower)} <Item name="Flower" /></span>
  </span>;
}

export default function CavesPage() {
  const { data: { dataSetFarm }, ui: { TryChecked } } = useAppCtx();
  const page = selectCurrentProjection(dataSetFarm, "cavesData");
  const [mix, setMix] = useState("Mushroom");
  const [crop, setCrop] = useState("Carrot");
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 10000); return () => clearInterval(timer); }, []);
  if (!page) return <section className="caves-page"><h2>Caves</h2><p>Cave data is unavailable. Refresh the farm to load this page.</p></section>;
  const choices = page.recipes || [];
  const selected = choices.find(row => row.name === mix && (mix !== "Mud" || row.crop === crop));
  const plan = selected?.[TryChecked ? "try" : "active"];
  const other = selected?.[TryChecked ? "active" : "try"];
  const mode = TryChecked ? "Try set" : "Active";
  const modeKey = TryChecked ? "try" : "active";
  const mixOptions = ["Mushroom", "Beetle", "Mud"].map(name => {
    const choice = choices.find(row => row.name === name && (name !== "Mud" || row.crop === crop));
    return { value: name, label: name, iconSrc: ITEM_ICONS[name], labelEnd: <RecipePrices plan={choice?.[modeKey]} showIngredient /> };
  });
  const cropOptions = choices.filter(row => row.name === "Mud").map(row => ({
    value: row.crop, label: row.crop, iconSrc: row[modeKey]?.inputs?.rows?.[0]?.img,
    labelEnd: <RecipePrices plan={row[modeKey]} />,
  }));
  const batchStatus = machine => machine.state === "idle" ? "Waiting for a mix"
    : machine.readyAt == null ? "Ready time unknown" : machine.readyAt > now ? `Growing · ${duration(machine.readyAt - now)} left` : "Ready to dig";
  const caveStatus = page.state === "unknown" ? "Cave state unknown" : page.state === "not-built" ? "Cave not built"
    : page.state === "unplaced" ? "Cave not placed" : page.buildingReadyAt > now ? "Cave under construction" : `Tier ${number(page.tier)}`;
  return <section className="caves-page" aria-label="Caves planner">
    <header className="caves-header"><div><h2>Caves</h2><p>{caveStatus} · {mode}</p></div></header>
    <div className="caves-stocks">{(page.stocks || []).map(row => <span key={row.name}><Item {...row} /><strong>{number(row.quantity)}</strong></span>)}</div>
    <div className="caves-layout">
      <article className="caves-card"><h3>Current batches</h3>
        {!page.machines?.length ? <p>No Myco Bin recorded on this farm.</p> : page.machines.map(machine => <div className="caves-machine" key={machine.id}>
          <strong>Bin {machine.id} {machine.recipe ? <Item name={machine.recipe} /> : null}</strong><span>{batchStatus(machine)}</span>
          {machine.state !== "idle" ? <><span>{machine.remainingTiles} / 25 tiles left</span>
            {machine.remainingByType ? <small className="caves-counts">{Object.entries(machine.remainingByType).map(([name, amount]) => <span key={name}><Item name={name} />{amount}</span>)}</small> : <small>Remaining tile types unknown</small>}
            {machine.canReplace ? <small>All Beetles found: this batch can be replaced.</small> : null}</> : null}
        </div>)}
        <p className="caves-note">Saved batches stay unchanged in Try.</p>
      </article>
      <article className="caves-card"><h3>Next batch</h3>
        <div className="caves-selectors"><DList title="Mix" ariaLabel="Cave mix" options={mixOptions} value={mix} onChange={setMix} emitEvent={false} height={26} menuMinWidth={350} menuClassName="caves-options" />
          {mix === "Mud" ? <DList title="Ingredient" ariaLabel="Mud ingredient" options={cropOptions} value={crop} onChange={setCrop} emitEvent={false} height={26} menuMinWidth={350} menuClassName="caves-options" searchable /> : null}</div>
        {plan ? <><Inputs rows={plan.inputs.rows} />
          {plan.firstBatch === true ? <p className="caves-note">First batch: Mushroom mix only, 10 minutes. Other mixes are shown for later batches.</p> : plan.firstBatch === null ? <p className="caves-note">First-batch status unknown; standard cycle shown. The first batch takes 10 minutes.</p> : null}
          <div className="caves-table-wrap"><table><thead><tr><th>Preparation</th><th>{mode}</th><th>{TryChecked ? "Active" : "Try set"}</th></tr></thead><tbody>
            <tr><th>Growth</th><td>{duration(plan.durationMs)}</td><td>{duration(other.durationMs)}</td></tr>
            <tr><th>Production cost · <Item name="Coins" /></th><td>{number(plan.inputs.productionCoins)}</td><td>{number(other.inputs.productionCoins)}</td></tr>
            <tr><th>Market inputs · <Item name="Flower" /></th><td>{number(plan.inputs.marketFlower)}</td><td>{number(other.inputs.marketFlower)}</td></tr>
          </tbody></table></div>
        </> : <p>Recipe data unavailable.</p>}
      </article>
      {plan ? <><article className="caves-card"><h3>Full patch · estimated output</h3>
        <p className="caves-counts">{Object.entries(plan.composition).map(([name, amount]) => <span key={name}><Item name={name} />{amount}</span>)}</p>
        <div className="caves-table-wrap"><table><thead><tr><th>Resource</th><th>{mode}</th><th>{TryChecked ? "Active" : "Try set"}</th></tr></thead><tbody>{Object.entries(plan.expectedOutput).map(([name, amount]) => <tr key={name}><th><Item name={name} img={page.stocks?.find(row => row.name === name)?.img} /></th><td>{number(amount)}</td><td>{number(other.expectedOutput[name])}</td></tr>)}</tbody></table></div>
        <p>Beetles for Pigs: <strong>{number(plan.beetleFeedXp)} XP</strong> on average.</p>
        <details className="caves-note"><summary>Averages · not guaranteed rewards</summary>Full 25-tile patch. Beetle feeding excludes Pig Onesie&apos;s bonus. No sale value or profit is inferred.</details>
      </article><article className="caves-card"><h3>Digging tools</h3>
        <div className="caves-table-wrap"><table><thead><tr><th>Estimate</th><th>{mode}</th><th>{TryChecked ? "Active" : "Try set"}</th></tr></thead><tbody>
          <tr><th><Item name="Sand Shovel" /> / patch</th><td>{number(plan.tools.expectedShovelsForFullPatch)}</td><td>{number(other.tools.expectedShovelsForFullPatch)}</td></tr>
          <tr><th><Item name="Sand Shovel" /> <Item name="Coins" /> / patch</th><td>{number(plan.tools.fullPatchShovelCoins)}</td><td>{number(other.tools.fullPatchShovelCoins)}</td></tr>
          <tr><th><Item name="Sand Drill" /> <Item name="Coins" /> / use</th><td>{number(plan.tools.expectedDrillCoins)}</td><td>{number(other.tools.expectedDrillCoins)}</td></tr>
          <tr><th>Shop stock + <Item name="Sand Shovel" /> / <Item name="Sand Drill" /></th><td>+{number(plan.tools.shovelStockBonus)} / +{number(plan.tools.drillStockBonus)}</td><td>+{number(other.tools.shovelStockBonus)} / +{number(other.tools.drillStockBonus)}</td></tr>
        </tbody></table></div><details className="caves-note"><summary>Tool estimates</summary>One shovel use per tile, with Sturdy Shovel savings averaged. A drill covers a 2×2 square; the total depends on the remaining tiles. Preparation costs are separate.</details>
      </article></> : null}
      <article className="caves-card"><h3>Next Cave tier</h3>{page.construction ? <p>Tier {page.construction.tier}: {page.construction.readyAt > now ? `${duration(page.construction.readyAt - now)} left` : "Construction finished — complete it in game"}</p>
        : page.nextTier ? <><p>Tier {page.nextTier.tier} · requires {page.nextTier.island} island · +1 Myco Bin</p><p>{number(page.nextTier.coins)} <Item name="Coins" /> · {duration(page.nextTier.durationMs)}</p><Inputs rows={page.nextTier.inputs} /></>
          : <p>{page.tier === 8 ? "Maximum Cave tier reached." : "Build the Cave to see the next upgrade."}</p>}</article>
    </div>
  </section>;
}
