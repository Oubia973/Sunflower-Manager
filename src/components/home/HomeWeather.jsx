import { useRef, useState } from "react";
import { imgcalendar, imgcancel, imgfullmoon, imgna, versionImageUrl } from "../../constants/images.js";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC",
});
const weekFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const dayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const DAY_MS = 86400000;
const WEEK_MS = 7 * DAY_MS;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const startOfDay = (at) => Math.floor(at / DAY_MS) * DAY_MS;
const startOfWeek = (day) => day - ((new Date(day).getUTCDay() + 6) % 7) * DAY_MS;
const eventsOnDay = (events, day) => events.filter(({ startAt, endAt }) => startAt < day + DAY_MS && endAt > day);

const eventIcons = {
    flood: "./icon/ui/flood.webp",
    tornado: "./icon/ui/tornado.webp",
    insectPlague: "./icon/ui/locust.webp",
    greatFreeze: "./icon/ui/great-freeze.webp",
    beeMigration: "./icon/ui/bee.webp",
    sunshower: "./icon/ui/sunshower.webp",
    heavyRains: "./icon/ui/water.png",
    bountifulHarvest: "./icon/ui/bountiful_harvest_icon.webp",
    fishFrenzy: "./icon/ui/fish_frenzy.webp",
    fullMoon: imgfullmoon,
    doubleDelivery: "./icon/ui/doubledelivery.webp",
};

function WeatherIcon({ src }) {
    return <img className="home-weather-icon" src={versionImageUrl(src)} alt="" />;
}

function EquipmentLabel({ name }) {
    const slug = name.toLowerCase().replaceAll(" ", "_");
    return <span className="home-weather-label"><WeatherIcon src={`./icon/nft/${slug}.webp`} />{name}</span>;
}

function EventProtection({ event, active }) {
    if (event.sources?.length) {
        return (
            <div className="home-weather-detail">
                {event.threat && <span>{active ? "Protected by" : "Expected protection"}</span>}
                {event.sources.map((name) => <EquipmentLabel key={name} name={name} />)}
            </div>
        );
    }
    if (!event.threat) return null;
    return (
        <div className="home-weather-detail">
            <WeatherIcon src={event.protected === false ? imgcancel : imgna} />
            {event.protected === false ? "Unprotected" : "Protection unknown"}
        </div>
    );
}

function WeatherCalendar({ events, now, today, selectedDay, onSelectDay }) {
    const firstWeek = startOfWeek(today);
    const lastDay = events.reduce((last, event) => Math.max(last, startOfDay(event.endAt - 1)), today);
    const day = Math.max(today, Math.min(selectedDay, lastDay));
    const week = startOfWeek(day);
    const days = WEEKDAYS.map((_, index) => week + index * DAY_MS);
    const selectedEvents = eventsOnDay(events, day);

    return (
        <>
            <div className="home-weather-week">
                <button type="button" aria-label="Previous week" disabled={week <= firstWeek}
                    onClick={() => onSelectDay(Math.max(today, week - WEEK_MS))}>‹</button>
                <strong>{weekFormat.formatRange(week, week + 6 * DAY_MS)}</strong>
                <button type="button" aria-label="Next week" disabled={week + WEEK_MS > lastDay}
                    onClick={() => onSelectDay(week + WEEK_MS)}>›</button>
            </div>
            <div className="home-weather-grid" role="group" aria-label="Forecast days">
                {WEEKDAYS.map((label) => <span className="home-weather-weekday" key={label}>{label}</span>)}
                {days.map((date) => {
                    const available = date >= today && date <= lastDay;
                    const dayEvents = available ? eventsOnDay(events, date) : [];
                    const label = [dayFormat.format(date), ...dayEvents.map(({ label }) => label)].join(", ");
                    return (
                        <button key={date} type="button" className="home-weather-day" disabled={!available}
                            aria-pressed={date === day} aria-current={date === today ? "date" : undefined}
                            aria-label={label} title={label} onClick={() => onSelectDay(date)}>
                            <span>{new Date(date).getUTCDate()}</span>
                            <span className="home-weather-day-icons">
                                {dayEvents.map((event) => (
                                    <WeatherIcon key={`${event.name}-${event.startAt}`} src={eventIcons[event.name] ?? imgcalendar} />
                                ))}
                            </span>
                        </button>
                    );
                })}
            </div>
            <section className="home-weather-selected" aria-label={dayFormat.format(day)}>
                <div className="home-weather-day-heading">
                    <strong>{dayFormat.format(day)}</strong><span>UTC</span>
                </div>
                {selectedEvents.length > 0 ? (
                    <ul className="home-weather-events">
                        {selectedEvents.map((event) => (
                            <li key={`${event.name}-${event.startAt}`}>
                                <strong className="home-weather-label">
                                    <WeatherIcon src={eventIcons[event.name] ?? imgcalendar} />{event.label}
                                </strong>
                                <span className="home-weather-dates">{dateFormat.format(event.startAt)} – {dateFormat.format(event.endAt)}</span>
                                <EventProtection event={event} active={event.startAt <= now} />
                            </li>
                        ))}
                    </ul>
                ) : <p>No events scheduled.</p>}
            </section>
        </>
    );
}

export default function HomeWeather({ weather, now }) {
    const dialogRef = useRef(null);
    const today = startOfDay(now);
    const [selectedDay, setSelectedDay] = useState(today);
    if (weather.mode === "none") return null;
    const events = weather.calendar.filter(({ endAt }) => endAt > now);
    const inProgress = ({ startAt }) => startAt <= now;
    const main = events.find((event) => event.threat !== undefined && inProgress(event))
        ?? events.find(inProgress) ?? events[0];
    const summary = main ? `${inProgress(main) ? "Current weather" : "Upcoming weather"} · ${main.label}` : "Farm weather";

    return (
        <div className="home-weather">
            <button type="button" className="home-weather-trigger" aria-haspopup="dialog" aria-label={summary} title={summary}
                onClick={() => {
                    setSelectedDay(today);
                    dialogRef.current?.showModal();
                }}>
                <WeatherIcon src={eventIcons[main?.name] ?? imgcalendar} />
            </button>
            <dialog ref={dialogRef} className="home-weather-dialog" aria-label="Farm weather">
                <form method="dialog" className="home-weather-heading">
                    <strong className="home-weather-label"><WeatherIcon src={imgcalendar} />Farm weather</strong>
                    <button type="submit" aria-label="Close weather">×</button>
                </form>
                {weather.mode === "unknown" && <p>Weather forecast unavailable.</p>}
                {events.length > 0 && (
                    <WeatherCalendar events={weather.calendar} now={now} today={today}
                        selectedDay={selectedDay} onSelectDay={setSelectedDay} />
                )}
                {weather.renew.length > 0 && (
                    <div className="home-weather-detail">
                        <strong>Needs renewal</strong>
                        {weather.renew.map((name) => <EquipmentLabel key={name} name={name} />)}
                    </div>
                )}
                {weather.mode !== "unknown" && events.length === 0 && <p>No events in the available forecast.</p>}
            </dialog>
        </div>
    );
}
