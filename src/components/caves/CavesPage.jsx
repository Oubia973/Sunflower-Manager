import React, { useEffect, useState } from "react";
import { useAppCtx } from "../../context/AppCtx";
import { selectCurrentProjection } from "../../utils/farmState";
import { imgcoins, imgsfl } from "../../constants/images";
import DList from "../../dlist";
import { ColorValue } from "../../fct";
import { lastKnownMerchantVisit, rememberMerchantVisit } from "./merchantHistory";
import { readBinHistory, rememberBinTools } from "./binHistory";
import "./CavesPage.css";

const number = value => value === null || value === undefined || !Number.isFinite(Number(value)) ? "Unknown" : Number(value).toLocaleString("en-US", { maximumFractionDigits: Math.abs(value) > 0 && Math.abs(value) < 0.001 ? 8 : 3 });
const duration = value => {
  if (value == null || !Number.isFinite(Number(value))) return "Unknown";
  const minutes = Math.max(0, Math.round(Number(value) / 60000));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h${minutes % 60 ? `${minutes % 60}min` : ""}` : `${minutes}min`;
};
const merchantDuration = value => value > 0 && value < 60_000 ? "< 1min" : duration(value);
const localDate = value => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const ITEM_ICONS = {
  Coins: imgcoins, Flower: imgsfl,
  Mushroom: "./icon/res/mushroom.png", "Wild Mushroom": "./icon/res/mushroom.png",
  "Magic Mushroom": "./icon/res/magic_mushroom.png", Beetle: "./icon/chapter16/green_beetle.webp",
  Mud: "./icon/chapter16/mud.webp", "Green Beetle": "./icon/chapter16/green_beetle.webp",
  "Blue Beetle": "./icon/chapter16/blue_beetle.webp", "Pink Beetle": "./icon/chapter16/pink_beetle.webp",
  "Amber Beetle": "./icon/chapter16/amber_beetle.webp", "Sand Shovel": "./icon/tools/sand_shovel.png",
  "Sand Drill": "./icon/tools/sand_drill.png",
};
function Item({ name, img, withName = false }) {
  const source = img || ITEM_ICONS[name];
  return <span className="caves-item" title={name}>
    {source && <img src={source} alt={withName ? "" : name} />}
    {(withName || !source) && name}
  </span>;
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

function Merchant({ page, now, farmId }) {
  const visit = page?.merchant;
  const open = !!visit && now >= visit.opensAt && now < visit.closesAt;
  const next = now < visit?.opensAt ? visit.opensAt : visit?.nextOpensAt;
  const hasCurrentOffers = open && visit.offers.length > 0;
  const archived = hasCurrentOffers || page?.state === "not-built" ? null : lastKnownMerchantVisit(farmId, visit, now);
  const offers = [...(hasCurrentOffers ? visit.offers : archived?.offers || [])].sort((a, b) => a.slot - b.slot);
  const end = open ? visit.closesAt : next;
  const futureVisit = now < visit?.opensAt;
  const start = open ? visit.opensAt : futureVisit ? archived?.closesAt : visit?.closesAt;
  const canShowProgress = Number.isFinite(start) && start <= now && end > now;
  const countdown = end > now ? merchantDuration(end - now) : null;
  const closed = archived?.closesAt <= now;
  const visitDate = archived && (closed ? archived.closesAt : archived.opensAt);
  return <article className="caves-card"><h3>Cave Merchant</h3>
    <p>{open ? `Open · closes in ${countdown}`
      : countdown ? `Away · returns in ${countdown}`
        : visit ? "Refresh the farm for the current visit."
          : page?.state === "not-built" ? "Build the Cave to unlock the merchant." : "Merchant offers are unavailable in this farm snapshot."}</p>
    {countdown && <div className="caves-merchant-schedule">
      {canShowProgress && <progress className="caves-merchant-progress" data-open={open}
        aria-label={open ? "Current visit progress" : "Time until next visit"}
        aria-valuetext={open ? `${countdown} until closing` : `${countdown} until return`}
        value={now - start} max={end - start} />}
      <small>
        {open ? "Closes" : "Returns"} <time dateTime={new Date(end).toISOString()}>{localDate(end)}</time>
        {" · "}{open || futureVisit ? "Visit length" : "Last visit lasted"} {merchantDuration(visit.closesAt - visit.opensAt)}
      </small>
    </div>}
    {archived && <p><strong>Last known offers</strong> · {closed ? "closed" : "visit began"} <time dateTime={new Date(visitDate).toISOString()}>
      {localDate(visitDate)}
    </time></p>}
    {offers.length ? <>
      <div className="caves-table-wrap"><table className="caves-merchant-table">
        <thead><tr><th>Offer</th><th>You give</th><th>You get</th><th>{archived ? "Recorded market difference" : "Market difference"}</th>
          {!archived && <th>Availability</th>}</tr></thead>
        <tbody>{offers.map(offer => {
          const difference = offer.differenceFlower;
          return <tr key={offer.slot}>
            <th scope="row">{offer.slot}</th>
            {[offer.cost, offer.reward].map((item, index) => <td key={index}>{number(item.quantity)} <Item {...item} withName />
              {item.flower != null && <small>{number(item.flower)} <Item name="Flower" /></small>}
            </td>)}
            <td>{difference == null ? <span title="Market price unavailable">—</span>
              : <strong style={{ color: ColorValue(difference, 0, 10) }}>
                {difference > 0 ? "+" : ""}{number(difference)} <Item name="Flower" />
              </strong>}</td>
            {!archived && <td>{offer.unlocked === false ? `Requires Cave tier ${offer.slot}`
              : offer.unlocked == null ? "Cave tier unknown"
                : offer.remaining === 0 ? "Sold out" : `${offer.remaining} left`}
              {offer.unlocked && offer.remaining > 0 && <small className={offer.cost.missing > 0 ? "caves-short" : undefined}>
                {offer.cost.owned == null ? "Stock unknown" : `Stock ${number(offer.cost.owned)}${offer.cost.missing > 0 ? ` · Missing ${number(offer.cost.missing)}` : ""}`}
              </small>}
            </td>}
          </tr>;
        })}</tbody>
      </table></div>
      <p className="caves-note">Flower market value received minus value given, before fees. Both items need a market price.</p>
    </> : page?.state !== "not-built" && <p>{open ? "No current offers in this snapshot." : "No previous offers recorded on this browser."}</p>}
  </article>;
}

function BinForecast({ forecast, previous }) {
  return <dl className="caves-bin-forecast" aria-label="Full patch estimate · Active">
    <dt>Tools</dt>
    <dd>{forecast.routes.map(route => <span className="caves-bin-route" key={route.drills}
      title={route.drills ? "Mixed route" : "Shovel route"}>
      {route.shovels} <Item name="Sand Shovel" />
      {route.drills > 0 && <>{route.drills} <Item name="Sand Drill" /></>}
      <strong>{route.coins == null ? "Unknown cost" : <>≈ {number(route.coins)} <Item name="Coins" /></>}</strong>
    </span>)}</dd>
    <dt>Yield</dt>
    <dd>{Object.entries(forecast.expectedOutput).map(([name, quantity]) => <span className="caves-bin-value" key={name}>
      <Item name={name} />{number(quantity)}
    </span>)}
      <strong className="caves-bin-value" title="Gross market value">
        {forecast.grossFlower == null ? "Market value unknown" : <>≈ {number(forecast.grossFlower)} <Item name="Flower" /></>}
      </strong>
    </dd>
    <dt>Last batch</dt>
    <dd>{previous ? <>
      {previous.unknownTiles > 0 && <span className="caves-bin-value">≤ {previous.unknownTiles} <Item name="Sand Shovel" /></span>}
      {previous.probableDrills > 0 && <span className="caves-bin-value">{previous.probableDrills} <Item name="Sand Drill" /> likely</span>}
      <span>{previous.tiles}/25 observed</span>
    </> : <span>No history on this browser</span>}
      <details className="caves-note caves-bin-details"><summary>Details</summary>
        Estimates cover the full patch with Active boosts. Tool costs include average Sturdy savings and ingredients.
        Rewards exclude the chapter VIP Beetle bonus.
        {previous && <> Last batch started {localDate(previous.startedAt)}. A single tile can come from either tool.
          Shovels are an upper estimate and actual tools consumed are unknown.</>}
      </details>
    </dd>
  </dl>;
}

const GOALS = [
  { key: "mud", label: "Mud", yield: plan => plan.expectedOutput.Mud },
  { key: "xp", label: "Pig XP", yield: plan => plan.beetleFeedXp },
  { key: "wild", label: "Wild Mushroom", yield: plan => plan.expectedOutput["Wild Mushroom"] },
  { key: "magic", label: "Magic Mushroom", yield: plan => plan.expectedOutput["Magic Mushroom"] },
];

function MixComparison({ choices, crop, modeKey, goal, onSelect }) {
  const alternativeKey = modeKey === "try" ? "active" : "try";
  const firstBatch = choices.some(row => row[modeKey]?.firstBatch === true);
  const rows = choices.filter(row => row.name !== "Mud" || row.crop === crop);
  const best = Math.max(-Infinity, ...rows.flatMap(row => {
    const plan = row[modeKey];
    const amount = plan && goal.yield(plan);
    return Number.isFinite(amount) && (!firstBatch || row.name === "Mushroom") ? [amount] : [];
  }));
  return <div className="caves-table-wrap"><table>
    <thead><tr><th>Mix</th><th>Inputs</th><th>Growth</th>
      {GOALS.map(column => <th className={column === goal ? "caves-goal" : undefined} key={column.key}>{column.label}</th>)}
    </tr></thead>
    <tbody>{rows.map(row => {
      const plan = row[modeKey], alternative = row[alternativeKey];
      if (!plan) return null;
      const later = firstBatch && row.name !== "Mushroom";
      return <tr key={row.name}>
        <th scope="row"><button type="button" className="caves-mix-button" onClick={() => onSelect(row.name)}>
          <Item name={row.name} withName /></button>{later && <small>Later batches</small>}</th>
        <td>{plan.inputs.rows.map(item => <small key={item.name} className={item.missing > 0 ? "caves-short" : undefined}>
          {number(item.quantity)} <Item {...item} withName />
          {item.missing == null ? " · Stock unknown" : item.missing === 0 ? " · In stock" : ` · Missing ${number(item.missing)}`}
        </small>)}</td>
        <td>{duration(plan.durationMs)}{alternative && alternative.durationMs !== plan.durationMs &&
          <small>{alternativeKey === "try" ? "Try" : "Active"} {duration(alternative.durationMs)}</small>}</td>
        {GOALS.map(column => {
          const current = column.yield(plan);
          const comparison = alternative && column.yield(alternative);
          return <td className={column === goal ? "caves-goal" : undefined} key={column.key}>
            {column === goal && current === best && !later ? <strong>{number(current)}</strong> : number(current)}
            {column === goal && comparison != null && comparison !== current &&
              <small>{alternativeKey === "try" ? "Try" : "Active"} {number(comparison)}</small>}
          </td>;
        })}
      </tr>;
    })}</tbody>
  </table></div>;
}

function machineOrder(machine, now) {
  if (machine.state === "idle") return 2;
  if (machine.readyAt == null) return 3;
  return machine.readyAt <= now ? 0 : 1;
}

export default function CavesPage() {
  const { data: { dataSetFarm }, ui: { TryChecked, cavesView } } = useAppCtx();
  const page = selectCurrentProjection(dataSetFarm, "cavesData");
  const farmId = dataSetFarm?.frmid;
  const merchant = page?.merchant;
  const observedMachines = page?.machines;
  const [mix, setMix] = useState("Mushroom");
  const [crop, setCrop] = useState("Carrot");
  const [goalKey, setGoalKey] = useState("mud");
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 10000); return () => clearInterval(timer); }, []);
  useEffect(() => { rememberMerchantVisit(farmId, merchant, Date.now()); }, [farmId, merchant]);
  useEffect(() => { rememberBinTools(farmId, observedMachines); }, [farmId, observedMachines]);
  if (!page && cavesView === "merchant") return <section className="caves-page"><Merchant now={now} farmId={farmId} /></section>;
  if (!page) return <section className="caves-page"><h2>Caves</h2><p>Cave data is unavailable. Refresh the farm to load this page.</p></section>;
  const choices = page.recipes || [];
  const selected = choices.find(row => row.name === mix && (mix !== "Mud" || row.crop === crop));
  const plan = selected?.[TryChecked ? "try" : "active"];
  const other = selected?.[TryChecked ? "active" : "try"];
  const mode = TryChecked ? "Try set" : "Active";
  const modeKey = TryChecked ? "try" : "active";
  const goal = GOALS.find(row => row.key === goalKey) || GOALS[0];
  const machines = [...(observedMachines || [])].sort((a, b) =>
    machineOrder(a, now) - machineOrder(b, now) ||
    (machineOrder(a, now) === 1 ? a.readyAt - b.readyAt : 0));
  const binHistory = cavesView === "merchant" ? {} : readBinHistory(farmId);
  const mixOptions = ["Mushroom", "Beetle", "Mud"].map(name => {
    const choice = choices.find(row => row.name === name && (name !== "Mud" || row.crop === crop));
    return { value: name, label: name, iconSrc: ITEM_ICONS[name], labelEnd: <RecipePrices plan={choice?.[modeKey]} showIngredient /> };
  });
  const stockOrder = row => {
    const missing = row[modeKey]?.inputs?.rows?.[0]?.missing;
    return missing === 0 ? 0 : missing == null ? 2 : 1;
  };
  const cropOptions = choices.filter(row => row.name === "Mud").sort((a, b) => stockOrder(a) - stockOrder(b))
    .map(row => ({
      value: row.crop, label: row.crop, iconSrc: row[modeKey]?.inputs?.rows?.[0]?.img,
      labelEnd: <RecipePrices plan={row[modeKey]} />,
    }));
  const batchStatus = machine => machine.state === "idle" ? "Waiting for a mix"
    : machine.readyAt == null ? "Ready time unknown" : machine.readyAt > now ? `Growing · ${duration(machine.readyAt - now)} left` : "Ready to dig";
  const caveStatus = page.state === "unknown" ? "Cave state unknown" : page.state === "not-built" ? "Cave not built"
    : page.state === "unplaced" ? "Cave not placed" : page.buildingReadyAt > now ? "Cave under construction" : `Tier ${number(page.tier)}`;
  const nextTier = page.nextTier;
  const mudShortage = nextTier?.inputs.find(row => row.name === "Mud")?.missing;
  const mudYield = plan?.expectedOutput.Mud;
  const coinsMissing = nextTier?.ownedCoins == null ? null : Math.max(0, nextTier.coins - nextTier.ownedCoins);
  const shortages = (nextTier?.inputs || []).filter(row => row.missing > 0)
    .map(row => `${number(row.missing)} ${row.name}`);
  if (coinsMissing > 0) shortages.push(`${number(coinsMissing)} Coins`);
  return <section className="caves-page" aria-label="Caves planner">
    <header className="caves-header"><div><h2>Caves</h2><p>{caveStatus}{cavesView !== "merchant" && ` · ${mode}`}</p></div></header>
    {cavesView === "merchant" ? <Merchant page={page} now={now} farmId={farmId} /> : <div className="caves-layout">
      <div className="caves-stocks" role="group" aria-label="Cave resource inventory">
        {(page.stocks || []).filter(row => row.name !== "Sand Shovel" && row.name !== "Sand Drill")
          .map(row => <span key={row.name}><Item {...row} /><strong>{number(row.quantity)}</strong></span>)}
      </div>
      <article className="caves-card"><h3>Current batches</h3>
        <div className="caves-stocks">{(page.stocks || []).filter(row => row.name === "Sand Shovel" || row.name === "Sand Drill")
          .map(row => <span key={row.name}><Item {...row} /><strong>{number(row.quantity)}</strong></span>)}</div>
        {!machines.length ? <p>No Myco Bin recorded on this farm.</p> : machines.map(machine => <div className="caves-machine" key={machine.id}>
          <strong>Bin {machine.id} {machine.recipe ? <Item name={machine.recipe} /> : null}</strong><span>{batchStatus(machine)}</span>
          {machine.state !== "idle" && !(machine.readyAt > now && machine.forecast) ? <><span>{machine.remainingTiles} / 25 tiles left</span>
            {machine.remainingByType ? <small className="caves-counts">{Object.entries(machine.remainingByType).map(([name, amount]) => <span key={name}><Item name={name} />{amount}</span>)}</small> : <small>Remaining tile types unknown</small>}
            {machine.canReplace && machine.readyAt != null && machine.readyAt <= now ? <small>All Beetles found · batch can be replaced</small> : null}</> : null}
          {machine.readyAt > now && (machine.forecast
            ? <BinForecast forecast={machine.forecast} previous={binHistory[machine.id]?.find?.(row => row.startedAt < machine.startedAt)} />
            : <small>Batch estimates unavailable in this farm snapshot.</small>)}
        </div>)}
      </article>
      <article className="caves-card"><h3>Next batch</h3>
        <div className="caves-selectors"><DList title="Mix" ariaLabel="Cave mix" options={mixOptions} value={mix} onChange={setMix} emitEvent={false} height={26} menuMinWidth={350} menuClassName="caves-options" />
          {cropOptions.length > 0 && <DList title="Mud ingredient" ariaLabel="Mud ingredient" options={cropOptions} value={crop}
            onChange={value => { setCrop(value); setMix("Mud"); }} emitEvent={false} height={26} menuMinWidth={350} menuClassName="caves-options" searchable />}
          <DList title="Goal" ariaLabel="Cave production goal" options={GOALS.map(({ key, label }) => ({ value: key, label }))} value={goalKey} onChange={setGoalKey} emitEvent={false} height={26} />
        </div>
        {choices.length > 0 && <><MixComparison choices={choices} crop={crop} modeKey={modeKey} goal={goal} onSelect={setMix} />
          <p className="caves-note">Estimated output per full patch.</p></>}
        {plan && other ? <><Inputs rows={plan.inputs.rows} />
          {plan.firstBatch === true ? <p className="caves-note">First batch: Mushroom mix only, 10 minutes. Other mixes are shown for later batches.</p> : plan.firstBatch === null ? <p className="caves-note">First-batch status unknown; standard cycle shown. The first batch takes 10 minutes.</p> : null}
          <div className="caves-table-wrap"><table><thead><tr><th>Preparation</th><th>{mode}</th><th>{TryChecked ? "Active" : "Try set"}</th></tr></thead><tbody>
            <tr><th>Growth</th><td>{duration(plan.durationMs)}</td><td>{duration(other.durationMs)}</td></tr>
            <tr><th>Production cost · <Item name="Coins" /></th><td>{number(plan.inputs.productionCoins)}</td><td>{number(other.inputs.productionCoins)}</td></tr>
            <tr><th>Market inputs · <Item name="Flower" /></th><td>{number(plan.inputs.marketFlower)}</td><td>{number(other.inputs.marketFlower)}</td></tr>
          </tbody></table></div>
        </> : <p>Recipe data unavailable.</p>}
      </article>
      {plan && other ? <><details className="caves-card"><summary>Full patch · estimated output</summary>
        <p className="caves-counts">{Object.entries(plan.composition).map(([name, amount]) => <span key={name}><Item name={name} />{amount}</span>)}</p>
        <div className="caves-table-wrap"><table><thead><tr><th>Resource</th><th>{mode}</th><th>{TryChecked ? "Active" : "Try set"}</th></tr></thead><tbody>{Object.entries(plan.expectedOutput).map(([name, amount]) => <tr key={name}><th><Item name={name} img={page.stocks?.find(row => row.name === name)?.img} /></th><td>{number(amount)}</td><td>{number(other.expectedOutput[name])}</td></tr>)}</tbody></table></div>
        <p>Beetles for Pigs: <strong>{number(plan.beetleFeedXp)} XP</strong> on average.</p>
        <p className="caves-note">Averages · not guaranteed rewards. Beetle feeding excludes Pig Onesie&apos;s bonus.</p>
      </details><details className="caves-card"><summary>Digging tools</summary>
        <div className="caves-table-wrap"><table><thead><tr><th>Estimate</th><th>{mode}</th><th>{TryChecked ? "Active" : "Try set"}</th></tr></thead><tbody>
          <tr><th><Item name="Sand Shovel" /> / patch</th><td>{number(plan.tools.expectedShovelsForFullPatch)}</td><td>{number(other.tools.expectedShovelsForFullPatch)}</td></tr>
          <tr><th><Item name="Sand Shovel" /> <Item name="Coins" /> / patch</th><td>{number(plan.tools.fullPatchShovelCoins)}</td><td>{number(other.tools.fullPatchShovelCoins)}</td></tr>
          <tr><th><Item name="Sand Drill" /> <Item name="Coins" /> / use</th><td>{number(plan.tools.expectedDrillCoins)}</td><td>{number(other.tools.expectedDrillCoins)}</td></tr>
          <tr><th>Shop stock + <Item name="Sand Shovel" /> / <Item name="Sand Drill" /></th><td>+{number(plan.tools.shovelStockBonus)} / +{number(plan.tools.drillStockBonus)}</td><td>+{number(other.tools.shovelStockBonus)} / +{number(other.tools.drillStockBonus)}</td></tr>
        </tbody></table></div><details className="caves-note"><summary>Tool estimates</summary>One shovel use per tile, with Sturdy Shovel savings averaged. A drill covers a 2×2 square; the total depends on the remaining tiles. Preparation costs are separate.</details>
      </details></> : null}
      <article className="caves-card"><h3>Next Cave tier</h3>{page.construction ? <p>Tier {page.construction.tier}: {page.construction.readyAt > now ? `${duration(page.construction.readyAt - now)} left` : "Construction finished — complete it in game"}</p>
        : nextTier ? <><p>Tier {nextTier.tier} · +1 Myco Bin · requires {nextTier.island} island</p>
          {shortages.length > 0 && <p className="caves-short"><strong>Missing {shortages.join(", ")}</strong></p>}
          {mudShortage > 0 && mudYield > 0 && !(plan.firstBatch && mix !== "Mushroom") &&
            <p>About {number(Math.ceil(mudShortage / mudYield))} fully dug {mix} {Math.ceil(mudShortage / mudYield) === 1 ? "batch" : "batches"} for the remaining Mud.</p>}
          <details className="caves-note"><summary>{number(nextTier.coins)} <Item name="Coins" /> · {duration(nextTier.durationMs)} · Materials</summary>
            <Inputs rows={nextTier.inputs} />
          </details></>
          : <p>{page.tier === 8 ? "Maximum Cave tier reached." : "Build the Cave to see the next upgrade."}</p>}</article>
    </div>}
  </section>;
}
